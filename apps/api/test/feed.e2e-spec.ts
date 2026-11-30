import request from 'supertest';
import type { App } from 'supertest/types.js';

import type { Prisma } from '../src/generated/prisma/client.js';
import { parseDateOnly } from '../src/users/age.js';
import {
  createTestApp,
  resetDatabase,
  signUp,
  type TestContext,
} from './utils.js';

interface FeedItem {
  id: string;
  description: string | null;
  budgetMin: number;
  tenant: { name: string; tenant: Record<string, unknown> | null } | null;
}

interface FeedPage {
  items: FeedItem[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

const DAY = 24 * 60 * 60_000;

const baseProfile = {
  name: 'Олена',
  birthDate: '1996-08-15',
  livingWith: 'alone',
  peopleCount: 1,
  pets: 'none',
  smoking: 'non_smoker',
};

describe('Feed (e2e)', () => {
  let ctx: TestContext;
  let server: App;
  let agentToken: string;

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
    agentToken = (await signUp(ctx, 'realtor@example.com', 'realtor')).token;
  });

  async function tenant(email: string, profile: object = {}): Promise<string> {
    const user = await signUp(ctx, email, 'tenant');
    await request(server)
      .put('/api/me/profile')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ ...baseProfile, ...profile })
      .expect(200);
    return user.id;
  }

  async function seed(
    tenantId: string,
    description: string,
    data: Partial<Prisma.ListingUncheckedCreateInput> = {},
  ): Promise<string> {
    const listing = await ctx.prisma.listing.create({
      data: {
        tenantId,
        description,
        city: 'kyiv',
        districts: [],
        budgetMin: 10000,
        budgetMax: 15000,
        currency: 'UAH',
        rooms: ['one'],
        moveInDate: new Date(Date.now() + 14 * DAY),
        rentTerm: 'year',
        expiresAt: new Date(Date.now() + 30 * DAY),
        ...data,
      },
    });
    return listing.id;
  }

  async function feed(query = '', token = agentToken): Promise<FeedPage> {
    const response = await request(server)
      .get(`/api/listings${query}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    return response.body as FeedPage;
  }

  function names(page: FeedPage): string[] {
    return page.items
      .map((item) => item.description ?? '')
      .sort((a, b) => a.localeCompare(b));
  }

  it('is available to realtors and owners only', async () => {
    const tenantUser = await signUp(ctx, 'tenant@example.com', 'tenant');
    const owner = await signUp(ctx, 'owner@example.com', 'owner');

    const forbidden = await request(server)
      .get('/api/listings')
      .set('Authorization', `Bearer ${tenantUser.token}`)
      .expect(403);
    expect(forbidden.body).toMatchObject({ code: 'AUTH_FORBIDDEN' });

    await request(server).get('/api/listings').expect(401);
    await expect(feed('', owner.token)).resolves.toMatchObject({ total: 0 });
  });

  it('shows only active listings that have not expired', async () => {
    const id = await tenant('tenant@example.com');
    await seed(id, 'active');
    await seed(id, 'paused', { status: 'paused' });
    await seed(id, 'closed', { status: 'closed' });
    await seed(id, 'overdue', { expiresAt: new Date(Date.now() - 1000) });

    const page = await feed();

    expect(names(page)).toEqual(['active']);
    expect(page.items[0]?.tenant?.name).toBe('Олена');
    expect(page.items[0]?.tenant?.tenant).not.toHaveProperty('birthDate');
  });

  it('filters by city and districts, listings with any district match', async () => {
    const id = await tenant('tenant@example.com');
    await seed(id, 'any district');
    await seed(id, 'pechersk', { districts: ['pecherskyi'] });
    await seed(id, 'obolon', { districts: ['obolonskyi', 'podilskyi'] });
    await seed(id, 'lviv', { city: 'lviv', districts: ['halytskyi'] });

    expect(names(await feed('?city=lviv'))).toEqual(['lviv']);
    expect(
      names(await feed('?city=kyiv&districts=pecherskyi,solomianskyi')),
    ).toEqual(['any district', 'pechersk']);
    expect(names(await feed('?city=kyiv&districts=podilskyi'))).toEqual([
      'any district',
      'obolon',
    ]);
  });

  it('shows listings whose budget overlaps the selected range in its currency', async () => {
    const id = await tenant('tenant@example.com');
    await seed(id, 'low', { budgetMin: 10000, budgetMax: 15000 });
    await seed(id, 'high', { budgetMin: 20000, budgetMax: 25000 });
    await seed(id, 'dollars', {
      budgetMin: 500,
      budgetMax: 700,
      currency: 'USD',
    });

    expect(
      names(await feed('?currency=UAH&budgetMin=14000&budgetMax=21000')),
    ).toEqual(['high', 'low']);
    expect(
      names(await feed('?currency=UAH&budgetMin=16000&budgetMax=19000')),
    ).toEqual([]);
    expect(names(await feed('?currency=UAH&budgetMin=22000'))).toEqual([
      'high',
    ]);
    expect(names(await feed('?currency=USD&budgetMax=600'))).toEqual([
      'dollars',
    ]);
  });

  it('filters by rooms and move-in date', async () => {
    const id = await tenant('tenant@example.com');
    await seed(id, 'studio soon', {
      rooms: ['studio'],
      moveInDate: new Date(Date.now() + 3 * DAY),
    });
    await seed(id, 'two later', {
      rooms: ['one', 'two'],
      moveInDate: new Date(Date.now() + 60 * DAY),
    });
    const inTenDays = new Date(Date.now() + 10 * DAY)
      .toISOString()
      .slice(0, 10);

    expect(names(await feed('?rooms=two,three'))).toEqual(['two later']);
    expect(names(await feed(`?moveInBy=${inTenDays}`))).toEqual([
      'studio soon',
    ]);
  });

  it('filters by pets and household from the tenant profile', async () => {
    const single = await tenant('single@example.com');
    const couple = await tenant('couple@example.com', {
      livingWith: 'partner',
      peopleCount: 2,
      pets: 'dog',
    });
    const family = await tenant('family@example.com', {
      livingWith: 'children',
      peopleCount: 3,
      pets: 'cat',
    });
    await seed(single, 'single');
    await seed(couple, 'couple');
    await seed(family, 'family');

    expect(names(await feed('?pets=without'))).toEqual(['single']);
    expect(names(await feed('?pets=with'))).toEqual(['couple', 'family']);
    expect(names(await feed('?household=alone,partner'))).toEqual([
      'couple',
      'single',
    ]);
    expect(names(await feed('?pets=with&household=children'))).toEqual([
      'family',
    ]);
  });

  it('sorts and paginates by 20', async () => {
    const id = await tenant('tenant@example.com');
    const now = Date.now();
    await ctx.prisma.listing.createMany({
      data: Array.from({ length: 23 }, (_, index) => ({
        tenantId: id,
        description: `listing ${index}`,
        city: 'kyiv',
        districts: [],
        budgetMin: 1000 * (index + 1),
        budgetMax: 1000 * (index + 2),
        currency: 'UAH' as const,
        rooms: ['one' as const],
        moveInDate: parseDateOnly('2027-01-15'),
        rentTerm: 'year' as const,
        expiresAt: new Date(now + 30 * DAY),
        createdAt: new Date(now - index * 60_000),
      })),
    });

    const first = await feed();
    expect(first).toMatchObject({
      total: 23,
      page: 1,
      pageSize: 20,
      pageCount: 2,
    });
    expect(first.items).toHaveLength(20);
    expect(first.items[0]?.description).toBe('listing 0');

    const second = await feed('?page=2');
    expect(second.items.map((item) => item.description)).toEqual([
      'listing 20',
      'listing 21',
      'listing 22',
    ]);

    const cheapest = await feed('?sort=budget_asc');
    expect(cheapest.items[0]?.budgetMin).toBe(1000);

    const priciest = await feed('?sort=budget_desc');
    expect(priciest.items[0]?.budgetMin).toBe(23000);
  });

  it('rejects inconsistent filters', async () => {
    const districts = await request(server)
      .get('/api/listings?districts=pecherskyi')
      .set('Authorization', `Bearer ${agentToken}`)
      .expect(400);
    expect(districts.body).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: [{ field: 'districts', rules: ['belongsToCity'] }],
    });

    const currency = await request(server)
      .get('/api/listings?budgetMin=1000')
      .set('Authorization', `Bearer ${agentToken}`)
      .expect(400);
    expect(currency.body).toMatchObject({
      details: [{ field: 'currency', rules: ['requiredWithBudget'] }],
    });

    for (const query of [
      '?city=paris',
      '?rooms=castle',
      '?moveInBy=2027-02-30',
      '?page=0',
      '?sort=random',
      '?currency=UAH&budgetMin=5000&budgetMax=1000',
      '?unknown=1',
    ]) {
      await request(server)
        .get(`/api/listings${query}`)
        .set('Authorization', `Bearer ${agentToken}`)
        .expect(400);
    }
  });
});
