import request from 'supertest';
import type { App } from 'supertest/types.js';

import { formatDateOnly } from '../src/users/age.js';
import { ListingsService } from '../src/listings/listings.service.js';
import {
  createTestApp,
  resetDatabase,
  signUp,
  type TestContext,
} from './utils.js';

function daysFromNow(days: number): string {
  return formatDateOnly(new Date(Date.now() + days * 24 * 60 * 60_000));
}

const listing = {
  city: 'kyiv',
  districts: ['pecherskyi', 'podilskyi'],
  budgetMin: 15000,
  budgetMax: 22000,
  currency: 'UAH',
  rooms: ['one', 'two'],
  moveInDate: daysFromNow(14),
  rentTerm: 'year',
  wishes: ['furniture', 'balcony'],
  description: ' Тиха квартира поруч з метро. ',
};

const tenantProfile = {
  name: 'Олена',
  birthDate: '1996-08-15',
  livingWith: 'partner',
  peopleCount: 2,
  pets: 'cat',
  smoking: 'non_smoker',
};

describe('Listings (e2e)', () => {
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

  async function tenant(email = 'tenant@example.com') {
    const user = await signUp(ctx, email, 'tenant');
    await request(server)
      .put('/api/me/profile')
      .set('Authorization', `Bearer ${user.token}`)
      .send(tenantProfile)
      .expect(200);
    return user;
  }

  function create(token: string, body: object = listing) {
    return request(server)
      .post('/api/listings')
      .set('Authorization', `Bearer ${token}`)
      .send(body);
  }

  function setStatus(token: string, id: string, status: string) {
    return request(server)
      .patch(`/api/listings/${id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status });
  }

  function extend(token: string, id: string) {
    return request(server)
      .post(`/api/listings/${id}/extend`)
      .set('Authorization', `Bearer ${token}`);
  }

  function view(token: string, id: string) {
    return request(server)
      .get(`/api/listings/${id}`)
      .set('Authorization', `Bearer ${token}`);
  }

  async function expire(id: string) {
    await ctx.prisma.listing.update({
      where: { id },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    return ctx.app.get(ListingsService).expireOverdue();
  }

  describe('create', () => {
    it('publishes a listing for 30 days', async () => {
      const { token } = await tenant();
      const response = await create(token).expect(201);
      const body = response.body as { expiresAt: string };
      const days =
        (new Date(body.expiresAt).getTime() - Date.now()) / (24 * 60 * 60_000);

      expect(response.body).toMatchObject({
        city: 'kyiv',
        districts: ['pecherskyi', 'podilskyi'],
        budgetMin: 15000,
        budgetMax: 22000,
        rooms: ['one', 'two'],
        moveInDate: listing.moveInDate,
        wishes: ['furniture', 'balcony'],
        description: 'Тиха квартира поруч з метро.',
        status: 'active',
      });
      expect(days).toBeGreaterThan(29.9);
      expect(days).toBeLessThan(30.1);
    });

    it('requires a filled in profile', async () => {
      const { token } = await signUp(ctx, 'tenant@example.com', 'tenant');
      const response = await create(token).expect(403);

      expect(response.body.code).toBe('PROFILE_REQUIRED');
    });

    it('is available to tenants only', async () => {
      const { token } = await signUp(ctx, 'realtor@example.com', 'realtor');
      const response = await create(token).expect(403);

      expect(response.body.code).toBe('AUTH_FORBIDDEN');
    });

    it('validates the fields', async () => {
      const { token } = await tenant();
      const response = await create(token, {
        ...listing,
        city: 'kharkiv',
        currency: 'EUR',
        rooms: [],
        moveInDate: daysFromNow(-1),
      }).expect(400);

      expect(response.body.details).toEqual(
        expect.arrayContaining([
          { field: 'city', rules: ['isIn'] },
          { field: 'currency', rules: ['isEnum'] },
          { field: 'rooms', rules: ['arrayMinSize'] },
          { field: 'moveInDate', rules: ['isMoveInDate'] },
        ]),
      );
    });

    it('rejects a move-in date more than a year ahead', async () => {
      const { token } = await tenant();

      await create(token, { ...listing, moveInDate: daysFromNow(400) }).expect(
        400,
      );
    });

    it('checks the districts and the budget range', async () => {
      const { token } = await tenant();
      const response = await create(token, {
        ...listing,
        districts: ['sykhivskyi'],
        budgetMin: 30000,
        budgetMax: 20000,
      }).expect(400);

      expect(response.body.details).toEqual([
        { field: 'districts', rules: ['belongsToCity'] },
        { field: 'budgetMax', rules: ['notLessThanMin'] },
      ]);
    });

    it('allows any district when none are chosen', async () => {
      const { token } = await tenant();

      await create(token, { ...listing, districts: [] }).expect(201);
    });
  });

  describe('open listing limit', () => {
    it('allows no more than 3 open listings, paused included', async () => {
      const { token } = await tenant();
      const first = await create(token).expect(201);
      await create(token).expect(201);
      await create(token).expect(201);
      await setStatus(token, first.body.id as string, 'paused').expect(200);

      const response = await create(token).expect(409);

      expect(response.body).toMatchObject({
        code: 'LISTING_LIMIT_REACHED',
        details: { limit: 3 },
      });
    });

    it('frees a slot when a listing is closed', async () => {
      const { token } = await tenant();
      const first = await create(token);
      await create(token);
      await create(token);
      await setStatus(token, first.body.id as string, 'closed').expect(200);

      await create(token).expect(201);
    });

    it('holds under concurrent requests', async () => {
      const { token } = await tenant();
      const responses = await Promise.all(
        Array.from({ length: 6 }, () => create(token)),
      );
      const statuses = responses
        .map((response) => response.status)
        .sort((a, b) => a - b);

      expect(statuses).toEqual([201, 201, 201, 409, 409, 409]);
      expect(await ctx.prisma.listing.count()).toBe(3);
    });
  });

  describe('read', () => {
    it('returns only own listings', async () => {
      const olena = await tenant('olena@example.com');
      const iryna = await tenant('iryna@example.com');
      await create(olena.token);
      await create(iryna.token);

      const response = await request(server)
        .get('/api/listings/my')
        .set('Authorization', `Bearer ${olena.token}`)
        .expect(200);

      expect(response.body).toHaveLength(1);
    });

    it('shows the author the listing with the public profile', async () => {
      const { token } = await tenant();
      const created = await create(token);
      const response = await view(token, created.body.id as string).expect(200);

      expect(response.body.isOwner).toBe(true);
      expect(response.body.tenant).toMatchObject({
        name: 'Олена',
        tenant: { livingWith: 'partner', pets: 'cat' },
      });
      expect(JSON.stringify(response.body)).not.toContain('1996-08-15');
    });

    it('shows active listings to realtors and owners', async () => {
      const { token } = await tenant();
      const realtor = await signUp(ctx, 'realtor@example.com', 'realtor');
      const created = await create(token);

      const response = await view(
        realtor.token,
        created.body.id as string,
      ).expect(200);

      expect(response.body.isOwner).toBe(false);
    });

    it('hides paused listings from agents and all listings from other tenants', async () => {
      const { token } = await tenant();
      const other = await tenant('other@example.com');
      const realtor = await signUp(ctx, 'realtor@example.com', 'realtor');
      const created = await create(token);
      const id = created.body.id as string;

      await view(other.token, id).expect(404);
      await setStatus(token, id, 'paused');
      await view(realtor.token, id).expect(404);
    });

    it('returns 404 for unknown and malformed ids', async () => {
      const { token } = await tenant();

      await view(token, '00000000-0000-4000-8000-000000000000').expect(404);
      await view(token, 'not-a-uuid').expect(404);
    });
  });

  describe('update', () => {
    it('lets the author edit an open listing', async () => {
      const { token } = await tenant();
      const created = await create(token);

      const response = await request(server)
        .put(`/api/listings/${created.body.id as string}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ ...listing, budgetMax: 25000, description: '' })
        .expect(200);

      expect(response.body).toMatchObject({
        budgetMax: 25000,
        description: null,
      });
    });

    it('hides other tenants listings', async () => {
      const { token } = await tenant();
      const other = await tenant('other@example.com');
      const created = await create(token);

      await request(server)
        .put(`/api/listings/${created.body.id as string}`)
        .set('Authorization', `Bearer ${other.token}`)
        .send(listing)
        .expect(404);
    });

    it('does not edit closed listings', async () => {
      const { token } = await tenant();
      const created = await create(token);
      const id = created.body.id as string;
      await setStatus(token, id, 'closed');

      const response = await request(server)
        .put(`/api/listings/${id}`)
        .set('Authorization', `Bearer ${token}`)
        .send(listing)
        .expect(409);

      expect(response.body.code).toBe('LISTING_NOT_EDITABLE');
    });
  });

  describe('status', () => {
    it('pauses, resumes and closes', async () => {
      const { token } = await tenant();
      const created = await create(token);
      const id = created.body.id as string;

      expect((await setStatus(token, id, 'paused')).body.status).toBe('paused');
      expect((await setStatus(token, id, 'active')).body.status).toBe('active');
      expect((await setStatus(token, id, 'closed')).body.status).toBe('closed');
    });

    it('does not reopen closed listings', async () => {
      const { token } = await tenant();
      const created = await create(token);
      const id = created.body.id as string;
      await setStatus(token, id, 'closed');

      const response = await setStatus(token, id, 'active').expect(409);

      expect(response.body.code).toBe('LISTING_INVALID_STATUS');
    });

    it('does not accept expired as a status from the client', async () => {
      const { token } = await tenant();
      const created = await create(token);

      await setStatus(token, created.body.id as string, 'expired').expect(400);
    });
  });

  describe('expiry', () => {
    it('expires overdue listings and hides them from agents', async () => {
      const { token } = await tenant();
      const realtor = await signUp(ctx, 'realtor@example.com', 'realtor');
      const created = await create(token);
      const id = created.body.id as string;

      expect(await expire(id)).toBe(1);

      const own = await view(token, id).expect(200);
      expect(own.body.status).toBe('expired');
      await view(realtor.token, id).expect(404);
      await setStatus(token, id, 'paused').expect(409);
    });

    it('reactivates an expired listing for another 30 days', async () => {
      const { token } = await tenant();
      const created = await create(token);
      const id = created.body.id as string;
      await expire(id);

      const response = await extend(token, id).expect(200);

      expect(response.body.status).toBe('active');
      expect(
        new Date(response.body.expiresAt as string).getTime(),
      ).toBeGreaterThan(Date.now() + 29 * 24 * 60 * 60_000);
    });

    it('respects the limit when reactivating', async () => {
      const { token } = await tenant();
      const old = await create(token);
      await expire(old.body.id as string);
      await create(token);
      await create(token);
      await create(token);

      const response = await extend(token, old.body.id as string).expect(409);

      expect(response.body.code).toBe('LISTING_LIMIT_REACHED');
    });

    it('extends an active listing without changing its status', async () => {
      const { token } = await tenant();
      const created = await create(token);
      const id = created.body.id as string;
      await setStatus(token, id, 'paused');

      const response = await extend(token, id).expect(200);

      expect(response.body.status).toBe('paused');
    });

    it('does not extend closed listings', async () => {
      const { token } = await tenant();
      const created = await create(token);
      const id = created.body.id as string;
      await setStatus(token, id, 'closed');

      await extend(token, id).expect(409);
    });
  });
});
