import { z } from 'zod'

import type { AgentProfilePayload, TenantProfilePayload } from '@/api/profile'
import {
  LIVING_WITH,
  OCCUPATIONS,
  PET_CHOICES,
  type Me,
  type Pets,
  type Role,
  SMOKING,
} from '@/api/types'
import { ageOn, isRealDate, MAX_AGE, MIN_AGE } from '@/utils/date'

export const NAME_MIN_LENGTH = 2
export const NAME_MAX_LENGTH = 60
export const ABOUT_MAX_LENGTH = 500
export const PETS_COMMENT_MAX_LENGTH = 100
export const AGENCY_MAX_LENGTH = 100
export const MAX_PEOPLE = 10
export const MAX_EXPERIENCE_YEARS = 60

const PHONE = /^\+?\d{10,15}$/

export function normalizePhone(value: string): string {
  return value.replace(/[\s()-]/g, '')
}

const requiredString = () => z.string({ message: 'validation.required' })

const name = requiredString()
  .trim()
  .min(1, { message: 'validation.required' })
  .min(NAME_MIN_LENGTH, { message: 'validation.nameMin' })
  .max(NAME_MAX_LENGTH, { message: 'validation.nameMax' })

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { message: 'validation.tooLong' })
    .optional()
    .or(z.null().transform(() => undefined))

const choice = <T extends readonly [string, ...string[]]>(values: T) =>
  z.enum(values, { message: 'validation.choose' })

const emptyToUndefined = (value: unknown) =>
  value === '' || value === null || (typeof value === 'number' && Number.isNaN(value))
    ? undefined
    : value

const toOptionalNumber = (value: unknown) => {
  const cleaned = emptyToUndefined(typeof value === 'string' ? value.trim() : value)
  return typeof cleaned === 'string' ? Number(cleaned) : cleaned
}

export const tenantProfileSchema = z
  .object({
    name,
    birthDate: requiredString()
      .min(1, { message: 'validation.required' })
      .refine(isRealDate, { message: 'validation.birthDate' })
      .refine(
        (value) => {
          const age = ageOn(value)
          return age >= MIN_AGE && age <= MAX_AGE
        },
        { message: 'validation.adult' },
      ),
    livingWith: choice(LIVING_WITH),
    peopleCount: z
      .number({ message: 'validation.required' })
      .int()
      .min(1, { message: 'validation.required' })
      .max(MAX_PEOPLE, { message: 'validation.peopleMax' }),
    pets: z
      .array(z.enum(PET_CHOICES), { message: 'validation.choose' })
      .min(1, { message: 'validation.choose' }),
    petsComment: optionalText(PETS_COMMENT_MAX_LENGTH),
    smoking: choice(SMOKING),
    occupation: z.preprocess(emptyToUndefined, z.enum(OCCUPATIONS).optional()),
    about: optionalText(ABOUT_MAX_LENGTH),
  })
  .superRefine((values, ctx) => {
    const livesAlone = values.livingWith === 'alone'

    if (livesAlone ? values.peopleCount !== 1 : values.peopleCount < 2) {
      ctx.addIssue({ code: 'custom', path: ['peopleCount'], message: 'validation.peopleMatch' })
    }

    if (values.pets.includes('none') && values.pets.length > 1) {
      ctx.addIssue({ code: 'custom', path: ['pets'], message: 'validation.petsNone' })
    }

    if (values.pets.includes('other') && !values.petsComment) {
      ctx.addIssue({ code: 'custom', path: ['petsComment'], message: 'validation.petsComment' })
    }
  })

export const agentProfileSchema = z.object({
  name,
  phone: requiredString()
    .trim()
    .min(1, { message: 'validation.required' })
    .refine((value) => PHONE.test(normalizePhone(value)), { message: 'validation.phone' }),
  agency: optionalText(AGENCY_MAX_LENGTH),
  experienceYears: z.preprocess(
    toOptionalNumber,
    z
      .number({ message: 'validation.experience' })
      .int({ message: 'validation.experience' })
      .min(0, { message: 'validation.experience' })
      .max(MAX_EXPERIENCE_YEARS, { message: 'validation.experience' })
      .optional(),
  ),
  about: optionalText(ABOUT_MAX_LENGTH),
})

export type TenantProfileValues = z.input<typeof tenantProfileSchema>
export type TenantProfileOutput = z.output<typeof tenantProfileSchema>
export type AgentProfileValues = z.input<typeof agentProfileSchema>
export type AgentProfileOutput = z.output<typeof agentProfileSchema>

function text(value: string | undefined): string | undefined {
  return value ? value : undefined
}

export function toTenantPayload(values: TenantProfileOutput): TenantProfilePayload {
  return {
    name: values.name,
    birthDate: values.birthDate,
    livingWith: values.livingWith,
    peopleCount: values.peopleCount,
    pets: values.pets.filter((pet): pet is Pets => pet !== 'none'),
    petsComment: values.pets.includes('other') ? text(values.petsComment) : undefined,
    smoking: values.smoking,
    occupation: values.occupation,
    about: text(values.about),
  }
}

export function toAgentPayload(values: AgentProfileOutput, role: Role): AgentProfilePayload {
  const isRealtor = role === 'realtor'

  return {
    name: values.name,
    phone: normalizePhone(values.phone),
    agency: isRealtor ? text(values.agency) : undefined,
    experienceYears: isRealtor ? values.experienceYears : undefined,
    about: text(values.about),
  }
}

export function tenantInitialValues(me: Me | null): Partial<TenantProfileValues> {
  const profile = me?.tenantProfile

  if (!profile) {
    return { name: '', birthDate: '', peopleCount: 1, pets: [], petsComment: '', about: '' }
  }

  return {
    ...profile,
    pets: profile.pets.length > 0 ? [...profile.pets] : ['none'],
    petsComment: profile.petsComment ?? '',
    occupation: profile.occupation ?? undefined,
    about: profile.about ?? '',
  }
}

export function agentInitialValues(me: Me | null): Partial<AgentProfileValues> {
  const profile = me?.agentProfile

  return {
    name: profile?.name ?? '',
    phone: profile?.phone ?? '',
    agency: profile?.agency ?? '',
    experienceYears: profile?.experienceYears ?? '',
    about: profile?.about ?? '',
  }
}
