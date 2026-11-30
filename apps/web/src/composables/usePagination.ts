import { computed, type MaybeRefOrGetter, toValue } from 'vue'
import { useRoute, useRouter } from 'vue-router'

export type PageItem = number | 'gap'

export function pageItems(current: number, total: number, siblings = 1): PageItem[] {
  if (total <= 1) {
    return []
  }

  const pages = new Set<number>([1, total])

  for (let page = current - siblings; page <= current + siblings; page += 1) {
    if (page >= 1 && page <= total) {
      pages.add(page)
    }
  }

  const sorted = [...pages].sort((a, b) => a - b)
  const items: PageItem[] = []

  for (const page of sorted) {
    const previous = items[items.length - 1]

    if (typeof previous === 'number' && page - previous === 2) {
      items.push(previous + 1)
    } else if (typeof previous === 'number' && page - previous > 2) {
      items.push('gap')
    }

    items.push(page)
  }

  return items
}

export function usePagination(pageCount: MaybeRefOrGetter<number>, key = 'page') {
  const route = useRoute()
  const router = useRouter()

  const page = computed(() => {
    const raw = route.query[key]
    const value = Number(Array.isArray(raw) ? raw[0] : raw)
    return Number.isInteger(value) && value > 1 ? value : 1
  })

  const total = computed(() => toValue(pageCount))
  const items = computed(() => pageItems(page.value, total.value))
  const hasPrevious = computed(() => page.value > 1)
  const hasNext = computed(() => page.value < total.value)

  function goTo(target: number, replace = false): Promise<unknown> {
    const query = { ...route.query, [key]: target > 1 ? String(target) : undefined }
    return replace ? router.replace({ query }) : router.push({ query })
  }

  return { page, total, items, hasPrevious, hasNext, goTo }
}
