import { describe, expect, it } from 'vitest'

import { listingInitialValues, listingSchema, toListingPayload } from '@/validation/listing'

const values = {
  city: 'kyiv',
  districts: ['pecherskyi'],
  budgetMin: '15 000',
  budgetMax: '22000',
  currency: 'UAH',
  rooms: ['one'],
  moveIn: 'within_month',
  rentTerm: 'year',
  wishes: ['balcony'],
  description: '  ',
}

interface ParseResult {
  error?: { issues: { path: PropertyKey[]; message: string }[] }
}

function issues(result: ParseResult) {
  return Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [issue.path.join('.'), issue.message]),
  )
}

describe('listing schema', () => {
  it('parses numbers with spaces and trims the description', () => {
    const parsed = listingSchema.parse(values)

    expect(parsed.budgetMin).toBe(15000)
    expect(parsed.budgetMax).toBe(22000)
    expect(toListingPayload(parsed).description).toBeUndefined()
  })

  it('requires the budget and at least one room', () => {
    expect(issues(listingSchema.safeParse({ ...values, budgetMin: '', rooms: [] }))).toEqual({
      budgetMin: 'validation.required',
      rooms: 'validation.roomsRequired',
    })
  })

  it('rejects a budget range where “to” is less than “from”', () => {
    expect(
      issues(listingSchema.safeParse({ ...values, budgetMin: '30000', budgetMax: '20000' })),
    ).toEqual({ budgetMax: 'validation.budgetRange' })
  })

  it('requires a move-in period from the list', () => {
    expect(issues(listingSchema.safeParse({ ...values, moveIn: undefined }))).toEqual({
      moveIn: 'validation.choose',
    })
    expect(issues(listingSchema.safeParse({ ...values, moveIn: 'tomorrow' }))).toEqual({
      moveIn: 'validation.choose',
    })
    expect(toListingPayload(listingSchema.parse(values)).moveIn).toBe('within_month')
  })

  it('rejects unknown currencies and budgets over the limit', () => {
    const result = issues(
      listingSchema.safeParse({ ...values, currency: 'EUR', budgetMax: '2000000' }),
    )

    expect(result.currency).toBe('validation.choose')
    expect(result.budgetMax).toBe('validation.budget')
  })
})

describe('listing initial values', () => {
  it('starts a new request in Kyiv, UAH, for a year', () => {
    expect(listingInitialValues()).toMatchObject({
      city: 'kyiv',
      currency: 'UAH',
      rentTerm: 'year',
      districts: [],
      rooms: [],
    })
  })

  it('copies arrays from an existing listing so the form does not mutate it', () => {
    const listing = {
      id: '1',
      city: 'lviv',
      districts: ['sykhivskyi'],
      budgetMin: 500,
      budgetMax: 700,
      currency: 'USD' as const,
      rooms: ['one' as const],
      moveIn: 'asap' as const,
      rentTerm: 'year' as const,
      wishes: [],
      description: null,
      status: 'active' as const,
      expiresAt: '',
      createdAt: '',
    }
    const initial = listingInitialValues(listing)

    expect(initial).toMatchObject({
      budgetMin: '500',
      budgetMax: '700',
      moveIn: 'asap',
      description: '',
    })
    expect(initial.districts).not.toBe(listing.districts)
  })
})
