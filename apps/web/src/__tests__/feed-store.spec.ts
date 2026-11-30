import { CanceledError } from 'axios'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/api/errors'
import { listingsApi } from '@/api/listings'
import type { FeedPage } from '@/api/types'
import { useFeedStore } from '@/stores/feed'

vi.mock('@/api/listings', () => ({
  listingsApi: {
    feed: vi.fn<(params: Record<string, string>, signal?: AbortSignal) => Promise<unknown>>(),
  },
}))

const api = vi.mocked(listingsApi)

function page(total: number): FeedPage {
  return { items: [], total, page: 1, pageSize: 20, pageCount: Math.ceil(total / 20) }
}

function deferred() {
  let resolve!: (value: FeedPage) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<FeedPage>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('feed store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('loads a page with the given parameters', async () => {
    api.feed.mockResolvedValue(page(3))
    const store = useFeedStore()

    await store.load({ city: 'kyiv' })

    expect(api.feed).toHaveBeenCalledWith({ city: 'kyiv' }, expect.any(AbortSignal))
    expect(store.result?.total).toBe(3)
    expect(store.loading).toBe(false)
  })

  it('cancels the previous request so a slow old answer does not win', async () => {
    const first = deferred()
    const second = deferred()
    api.feed.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    const store = useFeedStore()

    const firstLoad = store.load({ city: 'kyiv' })
    const secondLoad = store.load({ city: 'lviv' })
    const firstSignal = api.feed.mock.calls[0]?.[1]

    expect(firstSignal?.aborted).toBe(true)

    second.resolve(page(7))
    await secondLoad
    first.reject(new CanceledError())
    await firstLoad

    expect(store.result?.total).toBe(7)
    expect(store.error).toBeNull()
    expect(store.loading).toBe(false)
  })

  it('keeps the error code of a failed request', async () => {
    api.feed.mockRejectedValue(new ApiError(400, 'VALIDATION_FAILED', 'Validation failed'))
    const store = useFeedStore()

    await store.load({ budgetMin: '1' })

    expect(store.error).toBe('VALIDATION_FAILED')
    expect(store.loading).toBe(false)
  })
})
