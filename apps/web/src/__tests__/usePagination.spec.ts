import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, ref } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import { pageItems, usePagination } from '@/composables/usePagination'

describe('pageItems', () => {
  it('shows nothing for a single page', () => {
    expect(pageItems(1, 0)).toEqual([])
    expect(pageItems(1, 1)).toEqual([])
  })

  it('shows all pages when there are few', () => {
    expect(pageItems(2, 4)).toEqual([1, 2, 3, 4])
  })

  it('collapses distant pages into gaps', () => {
    expect(pageItems(1, 12)).toEqual([1, 2, 'gap', 12])
    expect(pageItems(6, 12)).toEqual([1, 'gap', 5, 6, 7, 'gap', 12])
    expect(pageItems(12, 12)).toEqual([1, 'gap', 11, 12])
  })

  it('shows a page instead of a gap that would hide only one page', () => {
    expect(pageItems(4, 12)).toEqual([1, 2, 3, 4, 5, 'gap', 12])
  })
})

describe('usePagination', () => {
  async function setup(path: string, pageCount = ref(5)) {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/feed', component: { template: '<div />' } }],
    })
    await router.push(path)
    await router.isReady()

    let api!: ReturnType<typeof usePagination>
    const Harness = defineComponent({
      setup() {
        api = usePagination(pageCount)
        return () => null
      },
    })
    mount(Harness, { global: { plugins: [router] } })

    return { router, api, pageCount }
  }

  it('reads the page from the url and falls back to the first one', async () => {
    expect((await setup('/feed?page=3')).api.page.value).toBe(3)
    expect((await setup('/feed?page=abc')).api.page.value).toBe(1)
    expect((await setup('/feed?page=-2')).api.page.value).toBe(1)
  })

  it('moves between pages and keeps filters', async () => {
    const { router, api } = await setup('/feed?city=kyiv&page=2')

    expect(api.hasPrevious.value).toBe(true)
    expect(api.hasNext.value).toBe(true)

    await api.goTo(5)
    expect(router.currentRoute.value.query).toEqual({ city: 'kyiv', page: '5' })
    expect(api.hasNext.value).toBe(false)

    await api.goTo(1)
    expect(router.currentRoute.value.query).toEqual({ city: 'kyiv' })
  })
})
