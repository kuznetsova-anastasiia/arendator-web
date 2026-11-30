import type { Currency } from '@/api/types'
import type { AppLocale } from '@/i18n'

const NUMBER_LOCALES: Record<AppLocale, string> = { uk: 'uk-UA', en: 'en-US' }

export function formatMoney(value: number, currency: Currency, locale: AppLocale): string {
  return new Intl.NumberFormat(NUMBER_LOCALES[locale], {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatBudget(
  min: number,
  max: number,
  currency: Currency,
  locale: AppLocale,
  upTo: (amount: string) => string,
): string {
  if (min <= 0) {
    return upTo(formatMoney(max, currency, locale))
  }

  if (min === max) {
    return formatMoney(max, currency, locale)
  }

  return `${formatMoney(min, currency, locale)} – ${formatMoney(max, currency, locale)}`
}

export function daysUntil(date: string, now: Date = new Date()): number {
  return Math.ceil((new Date(date).getTime() - now.getTime()) / (24 * 60 * 60_000))
}
