import { defineStore } from 'pinia'
import { ref } from 'vue'

import { dictionariesApi } from '@/api/listings'
import type { City, LocalizedName } from '@/api/types'
import { currentLocale } from '@/i18n'

export const useDictionariesStore = defineStore('dictionaries', () => {
  const cities = ref<City[]>([])
  let pending: Promise<City[]> | null = null

  function load(): Promise<City[]> {
    if (cities.value.length > 0) {
      return Promise.resolve(cities.value)
    }

    pending ??= dictionariesApi
      .cities()
      .then((result) => {
        cities.value = result
        return result
      })
      .finally(() => {
        pending = null
      })

    return pending
  }

  function localized(name: LocalizedName | undefined, fallback: string): string {
    return name ? name[currentLocale()] : fallback
  }

  function cityName(cityKey: string): string {
    return localized(cities.value.find((city) => city.key === cityKey)?.name, cityKey)
  }

  function districtName(cityKey: string, districtKey: string): string {
    const city = cities.value.find((item) => item.key === cityKey)
    const district = city?.districts.find((item) => item.key === districtKey)
    return localized(district?.name, districtKey)
  }

  function districtsOf(cityKey: string | undefined) {
    return cities.value.find((city) => city.key === cityKey)?.districts ?? []
  }

  return { cities, load, cityName, districtName, districtsOf }
})
