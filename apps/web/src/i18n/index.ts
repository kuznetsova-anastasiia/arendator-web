import { createI18n } from 'vue-i18n'

import en from './locales/en'
import uk from './locales/uk'
import type { MessageSchema } from './schema'

export const SUPPORTED_LOCALES = ['uk', 'en'] as const
export type AppLocale = (typeof SUPPORTED_LOCALES)[number]
export const DEFAULT_LOCALE: AppLocale = 'uk'

const STORAGE_KEY = 'arendator.locale'

export function isSupportedLocale(value: unknown): value is AppLocale {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value)
}

function readStoredLocale(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

export function detectLocale(
  stored: string | null = readStoredLocale(),
  browserLanguages: readonly string[] = typeof navigator === 'undefined' ? [] : navigator.languages,
): AppLocale {
  if (isSupportedLocale(stored)) {
    return stored
  }

  for (const language of browserLanguages) {
    const base = language.toLowerCase().split('-')[0]

    if (isSupportedLocale(base)) {
      return base
    }
  }

  return DEFAULT_LOCALE
}

const ukrainianPlural = new Intl.PluralRules('uk')

export function ukrainianPluralIndex(choice: number, choicesLength: number): number {
  const form = ukrainianPlural.select(choice)
  const index = form === 'one' ? 0 : form === 'few' ? 1 : 2
  return Math.min(index, choicesLength - 1)
}

export const i18n = createI18n<[MessageSchema], AppLocale, false>({
  legacy: false,
  locale: detectLocale(),
  fallbackLocale: DEFAULT_LOCALE,
  messages: { uk, en },
  pluralRules: { uk: ukrainianPluralIndex },
  datetimeFormats: {
    uk: {
      short: { year: 'numeric', month: 'long' },
      day: { day: 'numeric', month: 'long', year: 'numeric' },
    },
    en: {
      short: { year: 'numeric', month: 'long' },
      day: { day: 'numeric', month: 'long', year: 'numeric' },
    },
  },
})

export function setLocale(locale: AppLocale): void {
  i18n.global.locale.value = locale
  document.documentElement.lang = locale

  try {
    localStorage.setItem(STORAGE_KEY, locale)
  } catch {
    return
  }
}

export function currentLocale(): AppLocale {
  return i18n.global.locale.value
}
