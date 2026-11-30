import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { listingsApi } from '@/api/listings'
import type { Listing, ListingStatus } from '@/api/types'
import { useListingsStore } from '@/stores/listings'

vi.mock('@/api/listings', () => ({
  listingsApi: {
    mine: vi.fn<() => Promise<unknown>>(),
    create: vi.fn<(payload: unknown) => Promise<unknown>>(),
    setStatus: vi.fn<(id: string, status: string) => Promise<unknown>>(),
    extend: vi.fn<(id: string) => Promise<unknown>>(),
  },
}))

const api = vi.mocked(listingsApi)

function listing(id: string, status: ListingStatus): Listing {
  return {
    id,
    city: 'kyiv',
    districts: [],
    budgetMin: 10000,
    budgetMax: 15000,
    currency: 'UAH',
    rooms: ['one'],
    moveInDate: '2026-12-20',
    rentTerm: 'year',
    wishes: [],
    description: null,
    status,
    expiresAt: '2026-12-30T00:00:00.000Z',
    createdAt: '2026-11-30T00:00:00.000Z',
  }
}

describe('listings store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('splits listings into open and archived', async () => {
    api.mine.mockResolvedValue([
      listing('a', 'active'),
      listing('b', 'paused'),
      listing('c', 'expired'),
      listing('d', 'closed'),
    ])
    const store = useListingsStore()

    await store.load()

    expect(store.open.map((item) => item.id)).toEqual(['a', 'b'])
    expect(store.archived.map((item) => item.id)).toEqual(['c', 'd'])
    expect(store.canCreate).toBe(true)
  })

  it('counts paused listings towards the limit of 3', async () => {
    api.mine.mockResolvedValue([
      listing('a', 'active'),
      listing('b', 'paused'),
      listing('c', 'active'),
      listing('d', 'closed'),
    ])
    const store = useListingsStore()

    await store.load()

    expect(store.canCreate).toBe(false)
  })

  it('replaces a listing after a status change', async () => {
    api.mine.mockResolvedValue([listing('a', 'active'), listing('b', 'active')])
    api.setStatus.mockResolvedValue(listing('a', 'closed'))
    const store = useListingsStore()
    await store.load()

    await store.setStatus('a', 'closed')

    expect(store.mine).toHaveLength(2)
    expect(store.mine[0]?.status).toBe('closed')
    expect(store.open.map((item) => item.id)).toEqual(['b'])
  })

  it('puts a new listing first', async () => {
    api.mine.mockResolvedValue([listing('a', 'active')])
    api.create.mockResolvedValue(listing('new', 'active'))
    const store = useListingsStore()
    await store.load()

    await store.create({} as never)

    expect(store.mine.map((item) => item.id)).toEqual(['new', 'a'])
  })
})
