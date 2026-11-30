import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import { filterField, parseFilters, serializeFilters, useFilters } from '@/composables/useFilters'

const fields = {
  city: filterField.text(),
  rooms: filterField.list(['one', 'two', 'three'] as const),
  budget: filterField.integer(0, 1000),
  date: filterField.date(),
}

describe('filter fields', () => {
  it('reads valid values from the query', () => {
    expect(
      parseFilters(fields, { city: 'kyiv', rooms: 'one,two', budget: '500', date: '2027-01-15' }),
    ).toEqual({ city: 'kyiv', rooms: ['one', 'two'], budget: 500, date: '2027-01-15' })
  })

  it('drops values it does not understand', () => {
    expect(
      parseFilters(fields, { rooms: 'one,castle,one,', budget: '5000', date: '2027-02-30' }),
    ).toEqual({ city: undefined, rooms: ['one'], budget: undefined, date: undefined })
    expect(parseFilters(fields, { budget: '-1' }).budget).toBeUndefined()
    expect(parseFilters(fields, { budget: '1e3' }).budget).toBeUndefined()
  })

  it('takes the first value of a repeated parameter', () => {
    expect(parseFilters(fields, { city: ['lviv', 'kyiv'] }).city).toBe('lviv')
  })

  it('writes only filled values', () => {
    expect(
      serializeFilters(fields, { city: undefined, rooms: ['two', 'three'], budget: 0, date: '' }),
    ).toEqual({ rooms: 'two,three', budget: '0' })
  })
})

describe('useFilters', () => {
  async function setup(path: string) {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/feed', component: { template: '<div />' } }],
    })
    await router.push(path)
    await router.isReady()

    let api!: ReturnType<typeof useFilters<typeof fields>>
    const Harness = defineComponent({
      setup() {
        api = useFilters(fields)
        return () => null
      },
    })
    mount(Harness, { global: { plugins: [router] } })

    return { router, api }
  }

  it('reads filters from the url and counts active ones', async () => {
    const { api } = await setup('/feed?city=kyiv&rooms=one')

    expect(api.filters.value.city).toBe('kyiv')
    expect(api.filters.value.rooms).toEqual(['one'])
    expect(api.activeCount.value).toBe(2)
  })

  it('writes changes to the url, resets the page and keeps other parameters', async () => {
    const { router, api } = await setup('/feed?city=kyiv&page=3&tab=map')

    await api.update({ rooms: ['two'] })
    await flushPromises()

    expect(router.currentRoute.value.query).toEqual({ city: 'kyiv', rooms: 'two', tab: 'map' })
    expect(api.filters.value.rooms).toEqual(['two'])
  })

  it('removes a filter when it is cleared', async () => {
    const { router, api } = await setup('/feed?city=kyiv&rooms=one')

    await api.update({ city: undefined })

    expect(router.currentRoute.value.query).toEqual({ rooms: 'one' })
  })

  it('resets all filters', async () => {
    const { router, api } = await setup('/feed?city=kyiv&rooms=one&budget=10&tab=map')

    await api.reset()

    expect(router.currentRoute.value.query).toEqual({ tab: 'map' })
    expect(api.activeCount.value).toBe(0)
  })
})
