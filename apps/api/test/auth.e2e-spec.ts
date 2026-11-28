import request from 'supertest';
import type { App } from 'supertest/types.js';

import { REFRESH_REUSE_GRACE_MS } from '../src/auth/auth.service.js';
import { hashToken } from '../src/auth/tokens.js';
import {
  createTestApp,
  refreshCookie,
  resetDatabase,
  type TestContext,
} from './utils.js';

const email = 'anna@example.com';
const password = 'supersecret1';

describe('Auth (e2e)', () => {
  let ctx: TestContext;
  let server: App;

  beforeAll(async () => {
    ctx = await createTestApp();
    server = ctx.app.getHttpServer() as App;
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  beforeEach(async () => {
    await resetDatabase(ctx.prisma);
    ctx.mail.sent = [];
  });

  async function register(role = 'tenant', locale?: string) {
    return request(server)
      .post('/api/auth/register')
      .send({ email, password, role, locale });
  }

  async function registerAndVerify() {
    await register();
    const { token } = ctx.mail.last('verify', email);
    return request(server).post('/api/auth/verify-email').send({ token });
  }

  async function login(pass = password) {
    return request(server)
      .post('/api/auth/login')
      .send({ email, password: pass });
  }

  describe('register', () => {
    it('creates a user and sends a verification email', async () => {
      const response = await register('realtor', 'en');

      expect(response.status).toBe(204);
      const user = await ctx.prisma.user.findUniqueOrThrow({
        where: { email },
      });
      expect(user.role).toBe('realtor');
      expect(user.locale).toBe('en');
      expect(user.passwordHash).not.toBe(password);
      expect(ctx.mail.last('verify', email).locale).toBe('en');
    });

    it('normalizes the email address', async () => {
      await request(server)
        .post('/api/auth/register')
        .send({ email: '  Anna@Example.COM ', password, role: 'owner' });

      await expect(
        ctx.prisma.user.findUnique({ where: { email } }),
      ).resolves.not.toBeNull();
    });

    it('rejects a duplicate email', async () => {
      await register();
      const response = await register();

      expect(response.status).toBe(409);
      expect(response.body.code).toBe('AUTH_EMAIL_TAKEN');
    });

    it('returns field errors for invalid input', async () => {
      const response = await request(server)
        .post('/api/auth/register')
        .send({ email: 'nope', password: '123', role: 'admin' });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('VALIDATION_FAILED');
      expect(response.body.details).toEqual(
        expect.arrayContaining([
          { field: 'email', rules: ['isEmail'] },
          { field: 'password', rules: ['minLength'] },
          { field: 'role', rules: ['isEnum'] },
        ]),
      );
    });
  });

  describe('email verification', () => {
    it('blocks login until the email is verified', async () => {
      await register();
      const response = await login();

      expect(response.status).toBe(403);
      expect(response.body.code).toBe('AUTH_EMAIL_NOT_VERIFIED');
    });

    it('verifies the email and starts a session', async () => {
      const response = await registerAndVerify();

      expect(response.status).toBe(200);
      expect(response.body.accessToken).toEqual(expect.any(String));
      expect(response.body.user).toMatchObject({
        email,
        role: 'tenant',
        emailVerified: true,
      });
      expect(response.body.user.passwordHash).toBeUndefined();
      expect(refreshCookie(response)).toMatch(/^refresh_token=/);
    });

    it('does not accept the same link twice', async () => {
      await register();
      const { token } = ctx.mail.last('verify', email);
      await request(server).post('/api/auth/verify-email').send({ token });

      const response = await request(server)
        .post('/api/auth/verify-email')
        .send({ token });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('AUTH_INVALID_TOKEN');
    });

    it('invalidates the previous link when a new one is requested', async () => {
      await register();
      const first = ctx.mail.last('verify', email).token;

      await request(server)
        .post('/api/auth/resend-verification')
        .send({ email })
        .expect(204);
      const second = ctx.mail.last('verify', email).token;

      expect(second).not.toBe(first);
      await request(server)
        .post('/api/auth/verify-email')
        .send({ token: first })
        .expect(400);
      await request(server)
        .post('/api/auth/verify-email')
        .send({ token: second })
        .expect(200);
    });

    it('does not reveal unknown emails on resend', async () => {
      await request(server)
        .post('/api/auth/resend-verification')
        .send({ email: 'ghost@example.com' })
        .expect(204);

      expect(ctx.mail.sent).toHaveLength(0);
    });
  });

  describe('login', () => {
    it('returns a session for valid credentials', async () => {
      await registerAndVerify();
      const response = await login();

      expect(response.status).toBe(200);
      expect(response.body.expiresIn).toBe(900);
      expect(response.headers['set-cookie']?.[0]).toMatch(
        /HttpOnly; SameSite=Lax/,
      );
    });

    it('returns the same error for a wrong password and an unknown email', async () => {
      await registerAndVerify();
      const wrongPassword = await login('wrong-password');
      const unknownEmail = await request(server)
        .post('/api/auth/login')
        .send({ email: 'ghost@example.com', password });

      expect(wrongPassword.status).toBe(401);
      expect(unknownEmail.status).toBe(401);
      expect(wrongPassword.body).toEqual(unknownEmail.body);
      expect(wrongPassword.body.code).toBe('AUTH_INVALID_CREDENTIALS');
    });
  });

  describe('me', () => {
    it('returns the current user for a valid access token', async () => {
      const { body } = await registerAndVerify();
      const response = await request(server)
        .get('/api/me')
        .set('Authorization', `Bearer ${body.accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.email).toBe(email);
    });

    it('rejects requests without a token', async () => {
      const response = await request(server).get('/api/me');

      expect(response.status).toBe(401);
      expect(response.body.code).toBe('AUTH_UNAUTHORIZED');
    });

    it('rejects a tampered token', async () => {
      const { body } = await registerAndVerify();
      const response = await request(server)
        .get('/api/me')
        .set('Authorization', `Bearer ${body.accessToken}x`);

      expect(response.status).toBe(401);
    });
  });

  describe('refresh tokens', () => {
    it('rotates the refresh token', async () => {
      const verified = await registerAndVerify();
      const first = refreshCookie(verified);

      const response = await request(server)
        .post('/api/auth/refresh')
        .set('Cookie', first);

      expect(response.status).toBe(200);
      expect(refreshCookie(response)).not.toBe(first);
    });

    it('rejects a missing cookie', async () => {
      const response = await request(server).post('/api/auth/refresh');

      expect(response.status).toBe(401);
      expect(response.body.code).toBe('AUTH_INVALID_TOKEN');
    });

    it('revokes every session when an old token is reused', async () => {
      const verified = await registerAndVerify();
      const stolen = refreshCookie(verified);
      const rotated = await request(server)
        .post('/api/auth/refresh')
        .set('Cookie', stolen);
      const current = refreshCookie(rotated);

      await ctx.prisma.refreshToken.update({
        where: { tokenHash: hashToken(stolen.split('=')[1]) },
        data: { revokedAt: new Date(Date.now() - REFRESH_REUSE_GRACE_MS - 1) },
      });

      await request(server)
        .post('/api/auth/refresh')
        .set('Cookie', stolen)
        .expect(401);
      await request(server)
        .post('/api/auth/refresh')
        .set('Cookie', current)
        .expect(401);
    });

    it('keeps other sessions alive when a token is reused within the grace period', async () => {
      const verified = await registerAndVerify();
      const first = refreshCookie(verified);
      const rotated = await request(server)
        .post('/api/auth/refresh')
        .set('Cookie', first);

      await request(server)
        .post('/api/auth/refresh')
        .set('Cookie', first)
        .expect(401);
      await request(server)
        .post('/api/auth/refresh')
        .set('Cookie', refreshCookie(rotated))
        .expect(200);
    });

    it('revokes the session on logout', async () => {
      const verified = await registerAndVerify();
      const cookie = refreshCookie(verified);

      await request(server)
        .post('/api/auth/logout')
        .set('Cookie', cookie)
        .expect(204);
      await request(server)
        .post('/api/auth/refresh')
        .set('Cookie', cookie)
        .expect(401);
    });
  });

  describe('password reset', () => {
    it('resets the password and signs out everywhere', async () => {
      const verified = await registerAndVerify();
      const cookie = refreshCookie(verified);

      await request(server)
        .post('/api/auth/forgot-password')
        .send({ email })
        .expect(204);
      const { token } = ctx.mail.last('reset', email);

      await request(server)
        .post('/api/auth/reset-password')
        .send({ token, password: 'brand-new-password' })
        .expect(204);

      await request(server)
        .post('/api/auth/refresh')
        .set('Cookie', cookie)
        .expect(401);
      expect((await login()).status).toBe(401);
      expect((await login('brand-new-password')).status).toBe(200);
    });

    it('does not accept a reset token twice', async () => {
      await registerAndVerify();
      await request(server).post('/api/auth/forgot-password').send({ email });
      const { token } = ctx.mail.last('reset', email);

      await request(server)
        .post('/api/auth/reset-password')
        .send({ token, password: 'brand-new-password' })
        .expect(204);
      const response = await request(server)
        .post('/api/auth/reset-password')
        .send({ token, password: 'another-password' });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('AUTH_INVALID_TOKEN');
    });

    it('rejects a verification token used as a reset token', async () => {
      await register();
      const { token } = ctx.mail.last('verify', email);

      await request(server)
        .post('/api/auth/reset-password')
        .send({ token, password: 'brand-new-password' })
        .expect(400);
    });

    it('does not reveal unknown emails', async () => {
      await request(server)
        .post('/api/auth/forgot-password')
        .send({ email: 'ghost@example.com' })
        .expect(204);

      expect(ctx.mail.sent).toHaveLength(0);
    });

    it('verifies the email of an unverified user who resets the password', async () => {
      await register();
      await request(server).post('/api/auth/forgot-password').send({ email });
      const { token } = ctx.mail.last('reset', email);

      await request(server)
        .post('/api/auth/reset-password')
        .send({ token, password: 'brand-new-password' })
        .expect(204);

      expect((await login('brand-new-password')).status).toBe(200);
    });
  });
});
