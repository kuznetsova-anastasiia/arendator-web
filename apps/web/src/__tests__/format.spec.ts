import { describe, expect, it } from 'vitest'

import { daysUntil, formatBudget, formatMoney } from '@/utils/format'

const normalize = (value: string) => value.replace(/\s/g, ' ')
const upTo = (amount: string) => `up to ${amount}`

describe('formatMoney', () => {
  it('formats hryvnias and dollars for both languages', () => {
    expect(normalize(formatMoney(15000, 'UAH', 'uk'))).toBe('15 000 ₴')
    expect(formatMoney(15000, 'UAH', 'en')).toBe('₴15,000')
    expect(normalize(formatMoney(700, 'USD', 'uk'))).toBe('700 $')
    expect(formatMoney(700, 'USD', 'en')).toBe('$700')
  })
})

describe('formatBudget', () => {
  it('shows a range', () => {
    expect(formatBudget(500, 700, 'USD', 'en', upTo)).toBe('$500 – $700')
  })

  it('shows a single amount when both ends are equal', () => {
    expect(formatBudget(700, 700, 'USD', 'en', upTo)).toBe('$700')
  })

  it('shows “up to” when there is no minimum', () => {
    expect(formatBudget(0, 700, 'USD', 'en', upTo)).toBe('up to $700')
  })
})

describe('daysUntil', () => {
  it('rounds up partial days', () => {
    const now = new Date('2026-11-30T12:00:00Z')

    expect(daysUntil('2026-12-30T12:00:00Z', now)).toBe(30)
    expect(daysUntil('2026-11-30T13:00:00Z', now)).toBe(1)
    expect(daysUntil('2026-11-29T12:00:00Z', now)).toBe(-1)
  })
})
