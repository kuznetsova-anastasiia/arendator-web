import { useI18n } from 'vue-i18n'

import type { Listing } from '@/api/types'
import type { AppLocale } from '@/i18n'
import { useDictionariesStore } from '@/stores/dictionaries'
import { formatBudget } from '@/utils/format'

export function useListingFormat() {
  const { t, locale } = useI18n()
  const dictionaries = useDictionariesStore()

  function budget(listing: Pick<Listing, 'budgetMin' | 'budgetMax' | 'currency'>): string {
    return formatBudget(
      listing.budgetMin,
      listing.budgetMax,
      listing.currency,
      locale.value as AppLocale,
      (amount) => t('listings.upTo', { amount }),
    )
  }

  function place(listing: Pick<Listing, 'city' | 'districts'>): string {
    const city = dictionaries.cityName(listing.city)

    if (listing.districts.length === 0) {
      return `${city}, ${t('listings.anyDistrict')}`
    }

    const districts = listing.districts.map((key) => dictionaries.districtName(listing.city, key))
    return `${city}: ${districts.join(', ')}`
  }

  function rooms(listing: Pick<Listing, 'rooms'>): string {
    return listing.rooms.map((room) => t(`listings.roomsShort.${room}`)).join(', ')
  }

  function moveIn(listing: Pick<Listing, 'moveIn'>): string {
    return t(`listings.moveIn.${listing.moveIn}`)
  }

  return { budget, place, rooms, moveIn }
}
