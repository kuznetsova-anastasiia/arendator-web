import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { City } from '@/api/types'
import FeedFilters from '@/components/feed/FeedFilters.vue'
import type { FeedFilters as Filters } from '@/composables/useFeedFilters'
import { i18n, setLocale } from '@/i18n'

const cities: City[] = [
  {
    key: 'kyiv',
    name: { uk: 'Київ', en: 'Kyiv' },
    districts: [{ key: 'pecherskyi', name: { uk: 'Печерський', en: 'Pecherskyi' } }],
  },
  {
    key: 'lviv',
    name: { uk: 'Львів', en: 'Lviv' },
    districts: [{ key: 'halytskyi', name: { uk: 'Галицький', en: 'Halytskyi' } }],
  },
]

const empty: Filters = {
  city: undefined,
  districts: [],
  currency: undefined,
  budgetMin: undefined,
  budgetMax: undefined,
  rooms: [],
  moveInBy: undefined,
  pets: undefined,
  household: [],
  sort: undefined,
}

function render(filters: Partial<Filters> = {}, activeCount = 0) {
  return mount(FeedFilters, {
    props: { filters: { ...empty, ...filters }, cities, activeCount },
    global: { plugins: [i18n] },
  })
}

function label(wrapper: ReturnType<typeof render>, text: string) {
  const found = wrapper.findAll('label').find((item) => item.text() === text)

  if (!found) {
    throw new Error(`No label "${text}"`)
  }

  return found
}

describe('FeedFilters', () => {
  beforeEach(() => {
    setLocale('en')
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('asks to choose a city before districts', () => {
    const wrapper = render()

    expect(wrapper.text()).toContain('Choose a city to pick districts')
    expect(wrapper.text()).not.toContain('Pecherskyi')
  })

  it('clears districts when the city changes', async () => {
    const wrapper = render({ city: 'kyiv', districts: ['pecherskyi'] })

    await label(wrapper, 'Lviv').find('input').setValue(true)

    expect(wrapper.emitted('update')?.[0]).toEqual([{ city: 'lviv', districts: [] }])
  })

  it('applies the budget after the user stops typing', async () => {
    const wrapper = render()
    const [min, max] = wrapper.findAll('input[inputmode="numeric"]')

    await min!.setValue('15')
    await min!.setValue('15000')
    await max!.setValue('20000')
    expect(wrapper.emitted('update')).toBeUndefined()

    vi.advanceTimersByTime(400)

    expect(wrapper.emitted('update')).toEqual([[{ budgetMin: 15000, budgetMax: 20000 }]])
  })

  it('does not apply an upside down budget and explains why', async () => {
    const wrapper = render()
    const [min, max] = wrapper.findAll('input[inputmode="numeric"]')

    await min!.setValue('20000')
    await max!.setValue('100')
    vi.advanceTimersByTime(400)

    expect(wrapper.emitted('update')).toBeUndefined()
    expect(wrapper.find('[role="alert"]').text()).toContain('cannot be less')
  })

  it('emits pets and household filters', async () => {
    const wrapper = render()

    await label(wrapper, 'No pets').find('input').setValue(true)
    await label(wrapper, 'Couple').find('input').setValue(true)

    expect(wrapper.emitted('update')).toEqual([[{ pets: 'without' }], [{ household: ['partner'] }]])
  })

  it('offers a reset only when filters are active', async () => {
    expect(render().text()).not.toContain('Reset filters')

    const wrapper = render({ city: 'kyiv' }, 1)
    const reset = wrapper.findAll('button').find((button) => button.text() === 'Reset filters')
    await reset!.trigger('click')

    expect(wrapper.emitted('reset')).toHaveLength(1)
  })
})
