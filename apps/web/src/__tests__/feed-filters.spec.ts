import { describe, expect, it } from 'vitest'

import type { City } from '@/api/types'
import { type FeedFilters, toFeedParams } from '@/composables/useFeedFilters'

const cities: City[] = [
  {
    key: 'kyiv',
    name: { uk: 'Київ', en: 'Kyiv' },
    districts: [
      { key: 'pecherskyi', name: { uk: 'Печерський', en: 'Pecherskyi' } },
      { key: 'podilskyi', name: { uk: 'Подільський', en: 'Podilskyi' } },
    ],
  },
  { key: 'lviv', name: { uk: 'Львів', en: 'Lviv' }, districts: [] },
]

function filters(overrides: Partial<FeedFilters> = {}): FeedFilters {
  return {
    city: undefined,
    districts: [],
    currency: undefined,
    budgetMin: undefined,
    budgetMax: undefined,
    rooms: [],
    moveInBy: undefined,
    pets: undefined,
    household: [],
    sort: undefined,
    ...overrides,
  }
}

describe('toFeedParams', () => {
  it('sends nothing for empty filters on the first page', () => {
    expect(toFeedParams(filters(), 1, cities)).toEqual({})
  })

  it('sends filled filters and the page', () => {
    expect(
      toFeedParams(
        filters({ city: 'kyiv', rooms: ['one', 'two'], pets: 'with', sort: 'budget_asc' }),
        2,
        cities,
      ),
    ).toEqual({ city: 'kyiv', rooms: 'one,two', pets: 'with', sort: 'budget_asc', page: '2' })
  })

  it('adds the currency only together with a budget', () => {
    expect(toFeedParams(filters({ currency: 'USD' }), 1, cities)).toEqual({})
    expect(toFeedParams(filters({ budgetMin: 10000 }), 1, cities)).toEqual({
      budgetMin: '10000',
      currency: 'UAH',
    })
    expect(toFeedParams(filters({ budgetMax: 800, currency: 'USD' }), 1, cities)).toEqual({
      budgetMax: '800',
      currency: 'USD',
    })
  })

  it('skips a budget range that is upside down', () => {
    expect(toFeedParams(filters({ budgetMin: 900, budgetMax: 100 }), 1, cities)).toEqual({})
  })

  it('keeps only districts of the selected city', () => {
    expect(
      toFeedParams(filters({ city: 'kyiv', districts: ['pecherskyi', 'halytskyi'] }), 1, cities),
    ).toEqual({ city: 'kyiv', districts: 'pecherskyi' })
    expect(toFeedParams(filters({ city: 'paris', districts: ['pecherskyi'] }), 1, cities)).toEqual(
      {},
    )
  })

  it('does not send the default sort', () => {
    expect(toFeedParams(filters({ sort: 'newest' }), 1, cities)).toEqual({})
  })
})
