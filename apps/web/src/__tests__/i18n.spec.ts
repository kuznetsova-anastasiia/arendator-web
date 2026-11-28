import { describe, expect, it } from 'vitest'

import { detectLocale } from '@/i18n'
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
