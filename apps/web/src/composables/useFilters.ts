import { computed } from 'vue'
import { type LocationQuery, type LocationQueryRaw, useRoute, useRouter } from 'vue-router'

export interface FilterField<T> {
  parse(raw: string | undefined): T
  serialize(value: T): string | undefined
}

export type FilterFields = Record<string, FilterField<unknown>>

export type FilterValues<F> = {
  [K in keyof F]: F[K] extends FilterField<infer T> ? T : never
}

function isAllowed<T extends string>(value: string, allowed?: readonly T[]): value is T {
  return !allowed || (allowed as readonly string[]).includes(value)
}

export const filterField = {
  text<T extends string = string>(allowed?: readonly T[]): FilterField<T | undefined> {
    return {
      parse: (raw) => (raw && isAllowed(raw, allowed) ? raw : undefined),
      serialize: (value) => value || undefined,
    }
  },

  list<T extends string = string>(allowed?: readonly T[]): FilterField<T[]> {
    return {
      parse: (raw) => [
        ...new Set(
          (raw ?? '')
            .split(',')
            .map((item) => item.trim())
            .filter((item): item is T => item !== '' && isAllowed(item, allowed)),
        ),
      ],
      serialize: (value) => (value.length > 0 ? value.join(',') : undefined),
    }
  },

  integer(min: number, max: number): FilterField<number | undefined> {
    return {
      parse: (raw) => {
        if (!raw || !/^\d+$/.test(raw)) {
          return undefined
        }

        const value = Number(raw)
        return value >= min && value <= max ? value : undefined
      },
      serialize: (value) => (value === undefined ? undefined : String(value)),
    }
  },

  date(): FilterField<string | undefined> {
    return {
      parse: (raw) => {
        if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
          return undefined
        }

        const date = new Date(`${raw}T00:00:00Z`)
        return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(raw) ? raw : undefined
      },
      serialize: (value) => value || undefined,
    }
  },
}

function firstValue(raw: LocationQuery[string] | undefined): string | undefined {
  const value = Array.isArray(raw) ? raw[0] : raw
  return value ?? undefined
}

export function parseFilters<F extends FilterFields>(
  fields: F,
  query: LocationQuery,
): FilterValues<F> {
  const values: Record<string, unknown> = {}

  for (const [key, field] of Object.entries(fields)) {
    values[key] = field.parse(firstValue(query[key]))
  }

  return values as FilterValues<F>
}

export function serializeFilters<F extends FilterFields>(
  fields: F,
  values: FilterValues<F>,
): Record<string, string> {
  const query: Record<string, string> = {}

  for (const [key, field] of Object.entries(fields)) {
    const serialized = field.serialize(values[key as keyof F])

    if (serialized !== undefined) {
      query[key] = serialized
    }
  }

  return query
}

export interface UseFiltersOptions {
  resetKeys?: string[]
}

export function useFilters<F extends FilterFields>(fields: F, options: UseFiltersOptions = {}) {
  const route = useRoute()
  const router = useRouter()
  const resetKeys = options.resetKeys ?? ['page']

  const filters = computed(() => parseFilters(fields, route.query))
  const activeCount = computed(() => Object.keys(serializeFilters(fields, filters.value)).length)

  function otherParams(): LocationQueryRaw {
    const rest: LocationQueryRaw = {}

    for (const [key, value] of Object.entries(route.query)) {
      if (!(key in fields) && !resetKeys.includes(key)) {
        rest[key] = value
      }
    }

    return rest
  }

  async function update(patch: Partial<FilterValues<F>>): Promise<void> {
    const next = { ...filters.value, ...patch }
    await router.replace({ query: { ...otherParams(), ...serializeFilters(fields, next) } })
  }

  async function reset(): Promise<void> {
    await router.replace({ query: otherParams() })
  }

  return { filters, activeCount, update, reset }
}
