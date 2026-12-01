import { z } from 'zod'

import type { ListingPayload } from '@/api/listings'
import {
  CURRENCIES,
  type Listing,
  MOVE_IN_PERIODS,
  RENT_TERMS,
  ROOM_OPTIONS,
  WISHES,
} from '@/api/types'

export const MAX_BUDGET = 1_000_000
export const MAX_DISTRICTS = 10
export const DESCRIPTION_MAX_LENGTH = 1000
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
    moveIn: z.enum(MOVE_IN_PERIODS, { message: 'validation.choose' }),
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
    moveIn: values.moveIn,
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
    moveIn: listing.moveIn,
    rentTerm: listing.rentTerm,
    wishes: [...listing.wishes],
    description: listing.description ?? '',
  }
}
