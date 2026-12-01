import { http } from './http'
import type {
  City,
  Currency,
  FeedPage,
  Listing,
  ListingDetails,
  MoveInPeriod,
  RentTerm,
  RoomOption,
  Wish,
} from './types'

export interface ListingPayload {
  city: string
  districts: string[]
  budgetMin: number
  budgetMax: number
  currency: Currency
  rooms: RoomOption[]
  moveIn: MoveInPeriod
  rentTerm: RentTerm
  wishes: Wish[]
  description?: string
}

export type SettableStatus = 'active' | 'paused' | 'closed'

export const listingsApi = {
  async feed(params: Record<string, string>, signal?: AbortSignal): Promise<FeedPage> {
    const { data } = await http.get<FeedPage>('/listings', { params, signal })
    return data
  },

  async mine(): Promise<Listing[]> {
    const { data } = await http.get<Listing[]>('/listings/my')
    return data
  },

  async get(id: string): Promise<ListingDetails> {
    const { data } = await http.get<ListingDetails>(`/listings/${id}`)
    return data
  },

  async create(payload: ListingPayload): Promise<Listing> {
    const { data } = await http.post<Listing>('/listings', payload)
    return data
  },

  async update(id: string, payload: ListingPayload): Promise<Listing> {
    const { data } = await http.put<Listing>(`/listings/${id}`, payload)
    return data
  },

  async setStatus(id: string, status: SettableStatus): Promise<Listing> {
    const { data } = await http.patch<Listing>(`/listings/${id}/status`, { status })
    return data
  },

  async extend(id: string): Promise<Listing> {
    const { data } = await http.post<Listing>(`/listings/${id}/extend`)
    return data
  },
}

export const dictionariesApi = {
  async cities(): Promise<City[]> {
    const { data } = await http.get<City[]>('/dictionaries/cities')
    return data
  },
}
