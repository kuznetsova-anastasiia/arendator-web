import {
  CURRENCIES,
  FEED_SORTS,
  LIVING_WITH,
  MOVE_IN_PERIODS,
  PETS_FILTERS,
  ROOM_OPTIONS,
  type City,
} from '@/api/types'
import { MAX_BUDGET } from '@/validation/listing'
import { filterField, type FilterValues, serializeFilters, useFilters } from './useFilters'

export const feedFields = {
  city: filterField.text(),
  districts: filterField.list(),
  currency: filterField.text(CURRENCIES),
  budgetMin: filterField.integer(0, MAX_BUDGET),
  budgetMax: filterField.integer(0, MAX_BUDGET),
  rooms: filterField.list(ROOM_OPTIONS),
  moveIn: filterField.list(MOVE_IN_PERIODS),
  pets: filterField.text(PETS_FILTERS),
  household: filterField.list(LIVING_WITH),
  sort: filterField.text(FEED_SORTS),
}

export type FeedFilters = FilterValues<typeof feedFields>

export function toFeedParams(
  filters: FeedFilters,
  page: number,
  cities: City[],
): Record<string, string> {
  const city = cities.find((item) => item.key === filters.city)
  const hasBudget = filters.budgetMin !== undefined || filters.budgetMax !== undefined
  const budgetValid =
    filters.budgetMin === undefined ||
    filters.budgetMax === undefined ||
    filters.budgetMax >= filters.budgetMin

  const params = serializeFilters(feedFields, {
    ...filters,
    city: city?.key,
    districts: filters.districts.filter((key) =>
      city?.districts.some((district) => district.key === key),
    ),
    currency: hasBudget && budgetValid ? (filters.currency ?? 'UAH') : undefined,
    budgetMin: budgetValid ? filters.budgetMin : undefined,
    budgetMax: budgetValid ? filters.budgetMax : undefined,
    sort: filters.sort === 'newest' ? undefined : filters.sort,
  })

  if (page > 1) {
    params.page = String(page)
  }

  return params
}

export function useFeedFilters() {
  return useFilters(feedFields)
}
