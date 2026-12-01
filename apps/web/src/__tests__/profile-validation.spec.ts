import { describe, expect, it } from 'vitest'

import { ageOn, isRealDate, yearsAgo } from '@/utils/date'
import {
  agentProfileSchema,
  tenantProfileSchema,
  toAgentPayload,
  toTenantPayload,
} from '@/validation/profile'

const tenant = {
  name: 'Ірина',
  birthDate: '1996-08-15',
  livingWith: 'partner',
  peopleCount: 2,
  pets: ['none'],
  petsComment: '',
  smoking: 'non_smoker',
  occupation: undefined,
  about: '',
}

interface ParseResult {
  error?: { issues: { path: PropertyKey[]; message: string }[] }
}

function issues(result: ParseResult) {
  return Object.fromEntries(
    (result.error?.issues ?? []).map((issue) => [issue.path.join('.'), issue.message]),
  )
}

describe('date utils', () => {
  it('detects impossible dates', () => {
    expect(isRealDate('1998-02-28')).toBe(true)
    expect(isRealDate('1998-02-30')).toBe(false)
    expect(isRealDate('15.08.1996')).toBe(false)
  })

  it('calculates age and dates in the past', () => {
    const today = new Date('2026-11-28T12:00:00Z')

    expect(ageOn('2000-11-29', today)).toBe(25)
    expect(ageOn('2000-11-28', today)).toBe(26)
    expect(yearsAgo(18, today)).toBe('2008-11-28')
  })
})

describe('tenant profile schema', () => {
  it('accepts a valid profile', () => {
    expect(tenantProfileSchema.safeParse(tenant).success).toBe(true)
  })

  it('rejects minors and impossible dates', () => {
    expect(issues(tenantProfileSchema.safeParse({ ...tenant, birthDate: yearsAgo(17) }))).toEqual({
      birthDate: 'validation.adult',
    })
    expect(issues(tenantProfileSchema.safeParse({ ...tenant, birthDate: '1996-02-30' }))).toEqual({
      birthDate: 'validation.birthDate',
    })
  })

  it('requires the people count to match the household', () => {
    expect(
      issues(tenantProfileSchema.safeParse({ ...tenant, livingWith: 'alone', peopleCount: 2 })),
    ).toEqual({ peopleCount: 'validation.peopleMatch' })
    expect(issues(tenantProfileSchema.safeParse({ ...tenant, peopleCount: 1 }))).toEqual({
      peopleCount: 'validation.peopleMatch',
    })
  })

  it('requires a comment for other pets', () => {
    expect(issues(tenantProfileSchema.safeParse({ ...tenant, pets: ['cat', 'other'] }))).toEqual({
      petsComment: 'validation.petsComment',
    })
  })

  it('requires an answer about pets and keeps “none” alone', () => {
    expect(issues(tenantProfileSchema.safeParse({ ...tenant, pets: [] }))).toEqual({
      pets: 'validation.choose',
    })
    expect(issues(tenantProfileSchema.safeParse({ ...tenant, pets: ['none', 'cat'] }))).toEqual({
      pets: 'validation.petsNone',
    })
  })

  it('sends several pets and an empty list for no pets', () => {
    const several = tenantProfileSchema.parse({ ...tenant, pets: ['cat', 'dog'] })
    const none = tenantProfileSchema.parse(tenant)

    expect(toTenantPayload(several).pets).toEqual(['cat', 'dog'])
    expect(toTenantPayload(none).pets).toEqual([])
  })

  it('asks to choose options that were skipped', () => {
    const result = issues(
      tenantProfileSchema.safeParse({ ...tenant, livingWith: undefined, smoking: undefined }),
    )

    expect(result.livingWith).toBe('validation.choose')
    expect(result.smoking).toBe('validation.choose')
  })

  it('drops the pet comment unless the pet is other', () => {
    const parsed = tenantProfileSchema.parse({ ...tenant, pets: ['cat'], petsComment: 'Мурчик' })

    expect(toTenantPayload(parsed).petsComment).toBeUndefined()
    expect(toTenantPayload(parsed).about).toBeUndefined()
  })
})

describe('agent profile schema', () => {
  const agent = {
    name: 'Петро',
    phone: '+38 (067) 123-45-67',
    agency: '',
    experienceYears: '',
    about: '',
  }

  it('normalizes a formatted phone in the payload', () => {
    const parsed = agentProfileSchema.parse(agent)

    expect(toAgentPayload(parsed, 'realtor').phone).toBe('+380671234567')
  })

  it('rejects an invalid phone', () => {
    expect(issues(agentProfileSchema.safeParse({ ...agent, phone: '12345' }))).toEqual({
      phone: 'validation.phone',
    })
  })

  it('treats an empty experience as not set and parses numbers', () => {
    expect(agentProfileSchema.parse(agent).experienceYears).toBeUndefined()
    expect(agentProfileSchema.parse({ ...agent, experienceYears: '7' }).experienceYears).toBe(7)
    expect(issues(agentProfileSchema.safeParse({ ...agent, experienceYears: '70' }))).toEqual({
      experienceYears: 'validation.experience',
    })
  })

  it('does not send realtor-only fields for owners', () => {
    const parsed = agentProfileSchema.parse({ ...agent, agency: 'Агенція', experienceYears: '5' })

    expect(toAgentPayload(parsed, 'owner')).toEqual({
      name: 'Петро',
      phone: '+380671234567',
      agency: undefined,
      experienceYears: undefined,
      about: undefined,
    })
    expect(toAgentPayload(parsed, 'realtor')).toMatchObject({
      agency: 'Агенція',
      experienceYears: 5,
    })
  })
})
