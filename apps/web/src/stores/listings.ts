import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { type ListingPayload, listingsApi, type SettableStatus } from '@/api/listings'
import type { Listing, ListingStatus } from '@/api/types'

export const MAX_OPEN_LISTINGS = 3

const OPEN: ListingStatus[] = ['active', 'paused']

export const useListingsStore = defineStore('listings', () => {
  const mine = ref<Listing[]>([])
  const loaded = ref(false)

  const open = computed(() => mine.value.filter((listing) => OPEN.includes(listing.status)))
  const archived = computed(() => mine.value.filter((listing) => !OPEN.includes(listing.status)))
  const canCreate = computed(() => open.value.length < MAX_OPEN_LISTINGS)

  function upsert(listing: Listing): Listing {
    const index = mine.value.findIndex((item) => item.id === listing.id)

    if (index >= 0) {
      mine.value.splice(index, 1, listing)
    } else {
      mine.value.unshift(listing)
    }

    return listing
  }

  async function load(): Promise<Listing[]> {
    mine.value = await listingsApi.mine()
    loaded.value = true
    return mine.value
  }

  async function create(payload: ListingPayload): Promise<Listing> {
    return upsert(await listingsApi.create(payload))
  }

  async function update(id: string, payload: ListingPayload): Promise<Listing> {
    return upsert(await listingsApi.update(id, payload))
  }

  async function setStatus(id: string, status: SettableStatus): Promise<Listing> {
    return upsert(await listingsApi.setStatus(id, status))
  }

  async function extend(id: string): Promise<Listing> {
    return upsert(await listingsApi.extend(id))
  }

  function reset(): void {
    mine.value = []
    loaded.value = false
  }

  return { mine, loaded, open, archived, canCreate, load, create, update, setStatus, extend, reset }
})
