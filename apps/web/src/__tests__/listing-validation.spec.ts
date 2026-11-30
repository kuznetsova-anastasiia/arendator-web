import { describe, expect, it } from 'vitest'

import { toDateOnly } from '@/utils/date'
import {
  isMoveInDate,
  listingInitialValues,
  listingSchema,
  toListingPayload,
} from '@/validation/listing'

const inDays = (days: number) => toDateOnly(new Date(Date.now() + days * 24 * 60 * 60_000))

const values = {
  city: 'kyiv',
  districts: ['pecherskyi'],
  budgetMin: '15 000',
  budgetMax: '22000',
  currency: 'UAH',
  rooms: ['one'],
  moveInDate: inDays(10),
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

describe('isMoveInDate', () => {
  const today = new Date('2026-11-30T12:00:00Z')

  it('accepts dates from today to one year ahead', () => {
    expect(isMoveInDate('2026-11-30', today)).toBe(true)
    expect(isMoveInDate('2027-11-30', today)).toBe(true)
  })

  it('rejects past, far and impossible dates', () => {
    expect(isMoveInDate('2026-11-29', today)).toBe(false)
    expect(isMoveInDate('2027-12-01', today)).toBe(false)
    expect(isMoveInDate('2027-02-30', today)).toBe(false)
  })
})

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

  it('rejects a move-in date in the past', () => {
    expect(issues(listingSchema.safeParse({ ...values, moveInDate: inDays(-1) }))).toEqual({
      moveInDate: 'validation.moveInDate',
    })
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
      moveInDate: inDays(5),
      rentTerm: 'year' as const,
      wishes: [],
      description: null,
      status: 'active' as const,
      expiresAt: '',
      createdAt: '',
    }
    const initial = listingInitialValues(listing)

    expect(initial).toMatchObject({ budgetMin: '500', budgetMax: '700', description: '' })
    expect(initial.districts).not.toBe(listing.districts)
  })
})
