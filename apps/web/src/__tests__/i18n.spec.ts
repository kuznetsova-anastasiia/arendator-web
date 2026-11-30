import { describe, expect, it } from 'vitest'

import { detectLocale, i18n, ukrainianPluralIndex } from '@/i18n'
import en from '@/i18n/locales/en'
import uk from '@/i18n/locales/uk'

function keys(value: object, prefix = ''): string[] {
  return Object.entries(value).flatMap(([key, nested]) =>
    typeof nested === 'object' && nested !== null
      ? keys(nested, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  )
}

describe('detectLocale', () => {
  it('prefers the stored choice', () => {
    expect(detectLocale('en', ['uk-UA'])).toBe('en')
  })

  it('uses the first supported browser language', () => {
    expect(detectLocale(null, ['de-DE', 'en-US', 'uk'])).toBe('en')
    expect(detectLocale(null, ['uk-UA'])).toBe('uk')
  })

  it('falls back to Ukrainian', () => {
    expect(detectLocale(null, ['de-DE', 'pl'])).toBe('uk')
    expect(detectLocale('fr', [])).toBe('uk')
  })
})

describe('translations', () => {
  it('have the same keys in every language', () => {
    expect(keys(en).sort()).toEqual(keys(uk).sort())
  })

  it('have no empty strings', () => {
    for (const messages of [uk, en]) {
      const empty = keys(messages).filter((key) => {
        const value = key
          .split('.')
          .reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], messages)
        return value === ''
      })
      expect(empty).toEqual([])
    }
  })
})

describe('plurals', () => {
  it('picks the Ukrainian form by the last digits', () => {
    const forms = [1, 2, 5, 11, 21, 22, 25, 111].map((n) => ukrainianPluralIndex(n, 3))
    expect(forms).toEqual([0, 1, 2, 2, 0, 1, 2, 2])
  })

  it('formats the number of found requests in both languages', () => {
    const { t, locale } = i18n.global

    locale.value = 'uk'
    expect([1, 3, 5, 21].map((n) => t('feed.found', { n }, n))).toEqual([
      'Знайдено 1 запит',
      'Знайдено 3 запити',
      'Знайдено 5 запитів',
      'Знайдено 21 запит',
    ])

    locale.value = 'en'
    expect([1, 3].map((n) => t('feed.found', { n }, n))).toEqual([
      'Found 1 request',
      'Found 3 requests',
    ])
  })
})
