<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import {
  type City,
  type Currency,
  LIVING_WITH,
  type LivingWith,
  MOVE_IN_PERIODS,
  type MoveInPeriod,
  PETS_FILTERS,
  type PetsFilter,
  ROOM_OPTIONS,
  type RoomOption,
} from '@/api/types'
import BaseButton from '@/components/ui/BaseButton.vue'
import BudgetRange from '@/components/ui/BudgetRange.vue'
import ChipSelect from '@/components/ui/ChipSelect.vue'
import MultiChipSelect from '@/components/ui/MultiChipSelect.vue'
import type { FeedFilters } from '@/composables/useFeedFilters'
import { currentLocale } from '@/i18n'

const BUDGET_DEBOUNCE_MS = 400

const props = defineProps<{
  filters: FeedFilters
  cities: City[]
  activeCount: number
}>()

const emit = defineEmits<{
  update: [patch: Partial<FeedFilters>]
  reset: []
}>()

const { t } = useI18n()

const cityOptions = computed(() =>
  props.cities.map((city) => ({ value: city.key, label: city.name[currentLocale()] })),
)

const districtOptions = computed(() =>
  (props.cities.find((city) => city.key === props.filters.city)?.districts ?? []).map(
    (district) => ({ value: district.key, label: district.name[currentLocale()] }),
  ),
)

const roomOptions = computed(() =>
  ROOM_OPTIONS.map((room) => ({ value: room, label: t(`listings.rooms.${room}`) })),
)

const moveInOptions = computed(() =>
  MOVE_IN_PERIODS.map((value) => ({ value, label: t(`listings.moveIn.${value}`) })),
)

const petsOptions = computed(() =>
  PETS_FILTERS.map((value) => ({ value, label: t(`feed.pets.${value}`) })),
)

const householdOptions = computed(() =>
  LIVING_WITH.map((value) => ({ value, label: t(`feed.household.${value}`) })),
)

const budgetMin = ref('')
const budgetMax = ref('')
let budgetTimer: ReturnType<typeof setTimeout> | null = null

function toAmount(value: string): number | undefined {
  return value === '' ? undefined : Number(value)
}

const budgetError = computed(() => {
  const min = toAmount(budgetMin.value)
  const max = toAmount(budgetMax.value)
  return min !== undefined && max !== undefined && max < min
    ? t('validation.budgetRange')
    : undefined
})

watch(
  () => [props.filters.budgetMin, props.filters.budgetMax] as const,
  ([min, max]) => {
    if (budgetTimer) {
      return
    }

    budgetMin.value = min === undefined ? '' : String(min)
    budgetMax.value = max === undefined ? '' : String(max)
  },
  { immediate: true },
)

function cancelBudget(): void {
  if (budgetTimer) {
    clearTimeout(budgetTimer)
    budgetTimer = null
  }
}

function scheduleBudget(): void {
  cancelBudget()
  budgetTimer = setTimeout(() => {
    budgetTimer = null

    if (!budgetError.value) {
      emit('update', {
        budgetMin: toAmount(budgetMin.value),
        budgetMax: toAmount(budgetMax.value),
      })
    }
  }, BUDGET_DEBOUNCE_MS)
}

onBeforeUnmount(cancelBudget)

function setBudgetMin(value: string | number): void {
  budgetMin.value = String(value)
  scheduleBudget()
}

function setBudgetMax(value: string | number): void {
  budgetMax.value = String(value)
  scheduleBudget()
}

function setCity(city: string | null | undefined): void {
  emit('update', { city: city ?? undefined, districts: [] })
}

function reset(): void {
  cancelBudget()
  emit('reset')
}
</script>

<template>
  <form class="filters" @submit.prevent>
    <ChipSelect
      :model-value="filters.city"
      :label="t('feed.fields.city')"
      :options="cityOptions"
      clearable
      @update:model-value="setCity"
    />

    <MultiChipSelect
      v-if="filters.city"
      :model-value="filters.districts"
      :label="t('feed.fields.districts')"
      :options="districtOptions"
      @update:model-value="emit('update', { districts: $event })"
    />
    <p v-else class="filters__hint">{{ t('feed.cityHint') }}</p>

    <BudgetRange
      :min="budgetMin"
      :max="budgetMax"
      :currency="filters.currency ?? 'UAH'"
      :label="t('feed.fields.budget')"
      :max-error="budgetError"
      @update:min="setBudgetMin"
      @update:max="setBudgetMax"
      @update:currency="emit('update', { currency: $event as Currency })"
    />

    <MultiChipSelect
      :model-value="filters.rooms"
      :label="t('feed.fields.rooms')"
      :options="roomOptions"
      @update:model-value="emit('update', { rooms: $event as RoomOption[] })"
    />

    <MultiChipSelect
      :model-value="filters.moveIn"
      :label="t('feed.fields.moveIn')"
      :options="moveInOptions"
      @update:model-value="emit('update', { moveIn: $event as MoveInPeriod[] })"
    />

    <ChipSelect
      :model-value="filters.pets"
      :label="t('feed.fields.pets')"
      :options="petsOptions"
      clearable
      @update:model-value="emit('update', { pets: ($event as PetsFilter | null) ?? undefined })"
    />

    <MultiChipSelect
      :model-value="filters.household"
      :label="t('feed.fields.household')"
      :options="householdOptions"
      @update:model-value="emit('update', { household: $event as LivingWith[] })"
    />

    <BaseButton v-if="activeCount > 0" variant="ghost" block @click="reset">
      {{ t('feed.reset') }}
    </BaseButton>
  </form>
</template>

<style scoped>
.filters {
  display: grid;
  gap: var(--space-5);
}

.filters__hint {
  margin: calc(var(--space-3) * -1) 0 0;
  color: var(--color-muted);
  font-size: var(--text-sm);
}
</style>
