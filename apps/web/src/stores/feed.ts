import { isCancel } from 'axios'
import { defineStore } from 'pinia'
import { ref } from 'vue'

import { toApiError } from '@/api/errors'
import { listingsApi } from '@/api/listings'
import type { ApiErrorCode, FeedPage } from '@/api/types'

export const useFeedStore = defineStore('feed', () => {
  const result = ref<FeedPage | null>(null)
  const loading = ref(false)
  const error = ref<ApiErrorCode | null>(null)
  let controller: AbortController | null = null

  async function load(params: Record<string, string>): Promise<void> {
    controller?.abort()
    const current = new AbortController()
    controller = current

    loading.value = true
    error.value = null

    try {
      result.value = await listingsApi.feed(params, current.signal)
    } catch (caught) {
      if (isCancel(caught) || current.signal.aborted) {
        return
      }

      error.value = toApiError(caught).code
    } finally {
      if (controller === current) {
        loading.value = false
        controller = null
      }
    }
  }

  function reset(): void {
    controller?.abort()
    controller = null
    result.value = null
    loading.value = false
    error.value = null
  }

  return { result, loading, error, load, reset }
})
