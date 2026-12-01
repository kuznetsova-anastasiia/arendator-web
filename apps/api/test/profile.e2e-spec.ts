import sharp from 'sharp';
import request from 'supertest';
import type { App } from 'supertest/types.js';

import {
  createTestApp,
  resetDatabase,
  signUp,
  type TestContext,
} from './utils.js';

const tenantProfile = {
  name: ' Олена ',
  birthDate: '1998-04-21',
  livingWith: 'partner',
  peopleCount: 2,
  pets: ['cat'],
  smoking: 'non_smoker',
  occupation: 'employed',
  about: 'Шукаємо тиху квартиру поруч з метро.',
};

const agentProfile = {
  name: 'Петро',
  phone: '+38 (067) 123-45-67',
  agency: 'Київ Нерухомість',
  experienceYears: 7,
  about: 'Працюю з орендою на Подолі.',
};

function photo(): Promise<Buffer> {
  return sharp({
    create: { width: 900, height: 600, channels: 3, background: '#4a7c59' },
  })
    .jpeg()
    .withExif({ IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '50/1 27/1 0/1' } })
    .toBuffer();
}

describe('Profiles (e2e)', () => {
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
    ctx.storage.files.clear();
  });

  function saveProfile(token: string, body: object) {
    return request(server)
      .put('/api/me/profile')
      .set('Authorization', `Bearer ${token}`)
      .send(body);
  }

  describe('tenant profile', () => {
    it('starts without a profile', async () => {
      const { token } = await signUp(ctx, 'tenant@example.com', 'tenant');
      const response = await request(server)
        .get('/api/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body).toMatchObject({
        onboardingCompleted: false,
        tenantProfile: null,
        agentProfile: null,
        avatarUrl: null,
      });
    });

    it('saves the profile and completes onboarding', async () => {
      const { token } = await signUp(ctx, 'tenant@example.com', 'tenant');
      const response = await saveProfile(token, tenantProfile).expect(200);

      expect(response.body.onboardingCompleted).toBe(true);
      expect(response.body.tenantProfile).toEqual({
        name: 'Олена',
        birthDate: '1998-04-21',
        livingWith: 'partner',
        peopleCount: 2,
        pets: ['cat'],
        petsComment: null,
        smoking: 'non_smoker',
        occupation: 'employed',
        about: tenantProfile.about,
      });
    });

    it('updates an existing profile', async () => {
      const { token } = await signUp(ctx, 'tenant@example.com', 'tenant');
      await saveProfile(token, tenantProfile).expect(200);

      const response = await saveProfile(token, {
        ...tenantProfile,
        livingWith: 'alone',
        peopleCount: 1,
        pets: ['dog', 'other'],
        petsComment: 'Папуга',
        about: '',
      }).expect(200);

      expect(response.body.tenantProfile).toMatchObject({
        livingWith: 'alone',
        peopleCount: 1,
        pets: ['dog', 'other'],
        petsComment: 'Папуга',
        about: null,
      });
      expect(await ctx.prisma.tenantProfile.count()).toBe(1);
    });

    it('rejects minors and invalid dates', async () => {
      const { token } = await signUp(ctx, 'tenant@example.com', 'tenant');

      for (const birthDate of [
        '2015-01-01',
        '1900-01-01',
        '1998-02-30',
        '21.04.1998',
      ]) {
        const response = await saveProfile(token, {
          ...tenantProfile,
          birthDate,
        }).expect(400);
        expect(response.body.details).toEqual([
          { field: 'birthDate', rules: ['isAdultBirthDate'] },
        ]);
      }
    });

    it('requires the people count to match the household', async () => {
      const { token } = await signUp(ctx, 'tenant@example.com', 'tenant');

      const alone = await saveProfile(token, {
        ...tenantProfile,
        livingWith: 'alone',
        peopleCount: 2,
      }).expect(400);
      const withPartner = await saveProfile(token, {
        ...tenantProfile,
        peopleCount: 1,
      }).expect(400);

      for (const response of [alone, withPartner]) {
        expect(response.body.details).toEqual([
          { field: 'peopleCount', rules: ['matchesLivingWith'] },
        ]);
      }
    });

    it('requires a comment for other pets', async () => {
      const { token } = await signUp(ctx, 'tenant@example.com', 'tenant');
      const response = await saveProfile(token, {
        ...tenantProfile,
        pets: ['cat', 'other'],
      }).expect(400);

      expect(response.body.details[0].field).toBe('petsComment');
    });

    it('accepts no pets and rejects unknown or repeated ones', async () => {
      const { token } = await signUp(ctx, 'tenant@example.com', 'tenant');
      const response = await saveProfile(token, {
        ...tenantProfile,
        pets: [],
        petsComment: 'Не потрібен',
      }).expect(200);

      expect(response.body.tenantProfile).toMatchObject({
        pets: [],
        petsComment: null,
      });

      for (const pets of [['none'], ['cat', 'cat'], 'cat']) {
        await saveProfile(token, { ...tenantProfile, pets }).expect(400);
      }
    });

    it('rejects agent fields for tenants', async () => {
      const { token } = await signUp(ctx, 'tenant@example.com', 'tenant');
      const response = await saveProfile(token, {
        ...tenantProfile,
        phone: '+380671234567',
      }).expect(400);

      expect(response.body.details).toEqual([
        { field: 'phone', rules: ['whitelistValidation'] },
      ]);
    });
  });

  describe('agent profile', () => {
    it('saves a realtor profile with a normalized phone', async () => {
      const { token } = await signUp(ctx, 'realtor@example.com', 'realtor');
      const response = await saveProfile(token, agentProfile).expect(200);

      expect(response.body.agentProfile).toEqual({
        name: 'Петро',
        phone: '+380671234567',
        agency: 'Київ Нерухомість',
        experienceYears: 7,
        about: agentProfile.about,
      });
    });

    it('ignores realtor-only fields for owners', async () => {
      const { token } = await signUp(ctx, 'owner@example.com', 'owner');
      const response = await saveProfile(token, agentProfile).expect(200);

      expect(response.body.agentProfile).toMatchObject({
        agency: null,
        experienceYears: null,
      });
    });

    it('validates the phone number', async () => {
      const { token } = await signUp(ctx, 'realtor@example.com', 'realtor');
      const response = await saveProfile(token, {
        ...agentProfile,
        phone: '12345',
      }).expect(400);

      expect(response.body.details).toEqual([
        { field: 'phone', rules: ['matches'] },
      ]);
    });

    it('rejects tenant fields for agents', async () => {
      const { token } = await signUp(ctx, 'owner@example.com', 'owner');

      await saveProfile(token, tenantProfile).expect(400);
    });
  });

  describe('avatar', () => {
    function upload(token: string, file: Buffer, name = 'photo.jpg') {
      return request(server)
        .post('/api/me/avatar')
        .set('Authorization', `Bearer ${token}`)
        .attach('file', file, name);
    }

    it('stores a processed WebP and serves it', async () => {
      const { token } = await signUp(ctx, 'tenant@example.com', 'tenant');
      const response = await upload(token, await photo()).expect(200);
      const url = response.body.avatarUrl as string;

      expect(url).toMatch(/^\/api\/files\/avatars\/[0-9a-f-]{36}\.webp$/);

      const image = await request(server)
        .get(url)
        .buffer(true)
        .parse((res, done) => {
          const chunks: Buffer[] = [];
          res.on('data', (chunk: Buffer) => chunks.push(chunk));
          res.on('end', () => done(null, Buffer.concat(chunks)));
        })
        .expect(200);
      const metadata = await sharp(image.body as Buffer).metadata();

      expect(image.headers['content-type']).toBe('image/webp');
      expect(image.headers['cache-control']).toContain('immutable');
      expect(metadata).toMatchObject({
        format: 'webp',
        width: 512,
        height: 512,
      });
      expect(metadata.exif).toBeUndefined();
    });

    it('replaces the previous file', async () => {
      const { token } = await signUp(ctx, 'tenant@example.com', 'tenant');
      const first = await upload(token, await photo());
      const second = await upload(token, await photo());

      expect(second.body.avatarUrl).not.toBe(first.body.avatarUrl);
      expect(ctx.storage.files.size).toBe(1);
    });

    it('removes the avatar', async () => {
      const { token } = await signUp(ctx, 'tenant@example.com', 'tenant');
      await upload(token, await photo());

      const response = await request(server)
        .delete('/api/me/avatar')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(response.body.avatarUrl).toBeNull();
      expect(ctx.storage.files.size).toBe(0);
    });

    it('rejects files that are not images', async () => {
      const { token } = await signUp(ctx, 'tenant@example.com', 'tenant');
      const response = await upload(
        token,
        Buffer.from('MZ fake executable'),
        'photo.jpg',
      ).expect(400);

      expect(response.body.code).toBe('FILE_INVALID_IMAGE');
    });

    it('rejects files over 5 MB', async () => {
      const { token } = await signUp(ctx, 'tenant@example.com', 'tenant');
      const response = await upload(
        token,
        Buffer.alloc(5 * 1024 * 1024 + 1),
      ).expect(413);

      expect(response.body.code).toBe('FILE_TOO_LARGE');
    });

    it('does not serve files outside the avatars folder', async () => {
      await request(server)
        .get('/api/files/avatars/..%2Fsecret.txt')
        .expect(404);
      await request(server)
        .get('/api/files/avatars/not-a-uuid.webp')
        .expect(404);
    });
  });

  describe('public profile', () => {
    it('shows an age range instead of the birth date and hides contacts', async () => {
      const tenant = await signUp(ctx, 'tenant@example.com', 'tenant');
      const realtor = await signUp(ctx, 'realtor@example.com', 'realtor');
      await saveProfile(tenant.token, tenantProfile).expect(200);
      await saveProfile(realtor.token, agentProfile).expect(200);

      const tenantView = await request(server)
        .get(`/api/users/${tenant.id}`)
        .set('Authorization', `Bearer ${realtor.token}`)
        .expect(200);
      const realtorView = await request(server)
        .get(`/api/users/${realtor.id}`)
        .set('Authorization', `Bearer ${tenant.token}`)
        .expect(200);

      expect(tenantView.body.tenant.ageRange).toMatch(/^\d{2}-\d{2}$|^60\+$/);
      expect(JSON.stringify(tenantView.body)).not.toContain('1998-04-21');
      expect(JSON.stringify(tenantView.body)).not.toContain(
        'tenant@example.com',
      );
      expect(realtorView.body.agent).toEqual({
        agency: 'Київ Нерухомість',
        experienceYears: 7,
        about: agentProfile.about,
      });
      expect(JSON.stringify(realtorView.body)).not.toContain('380671234567');
    });

    it('returns 404 for users without a profile', async () => {
      const tenant = await signUp(ctx, 'tenant@example.com', 'tenant');
      const realtor = await signUp(ctx, 'realtor@example.com', 'realtor');

      await request(server)
        .get(`/api/users/${tenant.id}`)
        .set('Authorization', `Bearer ${realtor.token}`)
        .expect(404);
    });

    it('requires authentication', async () => {
      const tenant = await signUp(ctx, 'tenant@example.com', 'tenant');

      await request(server).get(`/api/users/${tenant.id}`).expect(401);
    });
  });
});
