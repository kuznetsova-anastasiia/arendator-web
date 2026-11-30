import { z } from 'zod'

import type { ListingPayload } from '@/api/listings'
import { CURRENCIES, type Listing, RENT_TERMS, ROOM_OPTIONS, WISHES } from '@/api/types'
import { isRealDate, toDateOnly } from '@/utils/date'

export const MAX_BUDGET = 1_000_000
export const MAX_DISTRICTS = 10
export const DESCRIPTION_MAX_LENGTH = 1000
export const MAX_MOVE_IN_DAYS = 365

export function isMoveInDate(value: string, today: Date = new Date()): boolean {
  if (!isRealDate(value)) {
    return false
  }

  const start = toDateOnly(today)
  const end = toDateOnly(new Date(today.getTime() + MAX_MOVE_IN_DAYS * 24 * 60 * 60_000))
  return value >= start && value <= end
}

const toNumber = (value: unknown) => {
  if (typeof value === 'string') {
    const trimmed = value.replace(/\s/g, '')
    return trimmed === '' ? undefined : Number(trimmed)
  }
  return value === null ? undefined : value
}

const budget = (min: number) =>
  z.preprocess(
    toNumber,
    z
      .number({ message: 'validation.required' })
      .int({ message: 'validation.budget' })
      .min(min, { message: 'validation.budget' })
      .max(MAX_BUDGET, { message: 'validation.budget' }),
  )

export const listingSchema = z
  .object({
    city: z.string({ message: 'validation.choose' }).min(1, { message: 'validation.choose' }),
    districts: z.array(z.string()).max(MAX_DISTRICTS, { message: 'validation.tooMany' }),
    budgetMin: budget(0),
    budgetMax: budget(1),
    currency: z.enum(CURRENCIES, { message: 'validation.choose' }),
    rooms: z
      .array(z.enum(ROOM_OPTIONS), { message: 'validation.roomsRequired' })
      .min(1, { message: 'validation.roomsRequired' }),
    moveInDate: z
      .string({ message: 'validation.required' })
      .min(1, { message: 'validation.required' })
      .refine((value) => isMoveInDate(value), { message: 'validation.moveInDate' }),
    rentTerm: z.enum(RENT_TERMS, { message: 'validation.choose' }),
    wishes: z.array(z.enum(WISHES)),
    description: z
      .string()
      .trim()
      .max(DESCRIPTION_MAX_LENGTH, { message: 'validation.tooLong' })
      .optional()
      .or(z.null().transform(() => undefined)),
  })
  .superRefine((values, ctx) => {
    if (values.budgetMax < values.budgetMin) {
      ctx.addIssue({ code: 'custom', path: ['budgetMax'], message: 'validation.budgetRange' })
    }
  })

export type ListingValues = z.input<typeof listingSchema>
export type ListingOutput = z.output<typeof listingSchema>

export function toListingPayload(values: ListingOutput): ListingPayload {
  return {
    city: values.city,
    districts: values.districts,
    budgetMin: values.budgetMin,
    budgetMax: values.budgetMax,
    currency: values.currency,
    rooms: values.rooms,
    moveInDate: values.moveInDate,
    rentTerm: values.rentTerm,
    wishes: values.wishes,
    description: values.description ? values.description : undefined,
  }
}

export function listingInitialValues(listing?: Listing | null): Partial<ListingValues> {
  if (!listing) {
    return {
      city: 'kyiv',
      districts: [],
      budgetMin: '',
      budgetMax: '',
      currency: 'UAH',
      rooms: [],
      moveInDate: '',
      rentTerm: 'year',
      wishes: [],
      description: '',
    }
  }

  return {
    city: listing.city,
    districts: [...listing.districts],
    budgetMin: String(listing.budgetMin),
    budgetMax: String(listing.budgetMax),
    currency: listing.currency,
    rooms: [...listing.rooms],
    moveInDate: listing.moveInDate,
    rentTerm: listing.rentTerm,
    wishes: [...listing.wishes],
    description: listing.description ?? '',
  }
}
