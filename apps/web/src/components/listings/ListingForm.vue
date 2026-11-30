<script setup lang="ts">
import { computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import { RENT_TERMS, ROOM_OPTIONS, WISHES, type Listing } from '@/api/types'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import BudgetRange from '@/components/ui/BudgetRange.vue'
import ChipSelect from '@/components/ui/ChipSelect.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import MultiChipSelect from '@/components/ui/MultiChipSelect.vue'
import { useApiForm } from '@/composables/useApiForm'
import { useErrorMessage } from '@/composables/useErrorMessage'
import { useDictionariesStore } from '@/stores/dictionaries'
import { toDateOnly } from '@/utils/date'
import {
  DESCRIPTION_MAX_LENGTH,
  type ListingOutput,
  listingInitialValues,
  listingSchema,
  MAX_MOVE_IN_DAYS,
} from '@/validation/listing'
import { zodSchema } from '@/validation/zod-schema'

const props = defineProps<{
  listing?: Listing | null
  submitLabel: string
  save: (values: ListingOutput) => Promise<void>
}>()

defineEmits<{ cancel: [] }>()

const { t, locale } = useI18n()
const { errorMessage, fieldMessage } = useErrorMessage()
const dictionaries = useDictionariesStore()

const form = useApiForm({
  schema: zodSchema(listingSchema),
  initialValues: listingInitialValues(props.listing),
})

const [city] = form.defineField('city')
const [districts] = form.defineField('districts')
const [budgetMin, budgetMinAttrs] = form.defineField('budgetMin', { validateOnModelUpdate: false })
const [budgetMax, budgetMaxAttrs] = form.defineField('budgetMax', { validateOnModelUpdate: false })
const [currency] = form.defineField('currency')
const [rooms] = form.defineField('rooms')
const [moveInDate, moveInAttrs] = form.defineField('moveInDate', { validateOnModelUpdate: false })
const [rentTerm] = form.defineField('rentTerm')
const [wishes] = form.defineField('wishes')
const [description, descriptionAttrs] = form.defineField('description', {
  validateOnModelUpdate: false,
})

const asText = (value: unknown): string =>
  value === undefined || value === null ? '' : String(value)

const budgetMinText = computed({
  get: () => asText(budgetMin.value),
  set: (value: string | number) => {
    budgetMin.value = value
  },
})

const budgetMaxText = computed({
  get: () => asText(budgetMax.value),
  set: (value: string | number) => {
    budgetMax.value = value
  },
})

watch(city, (next, previous) => {
  if (previous !== undefined && next !== previous) {
    districts.value = []
  }
})

const cityOptions = computed(() =>
  dictionaries.cities.map((item) => ({
    value: item.key,
    label: item.name[locale.value as 'uk' | 'en'],
  })),
)
const districtOptions = computed(() =>
  dictionaries.districtsOf(city.value).map((item) => ({
    value: item.key,
    label: item.name[locale.value as 'uk' | 'en'],
  })),
)
const roomOptions = computed(() =>
  ROOM_OPTIONS.map((value) => ({ value, label: t(`listings.rooms.${value}`) })),
)
const termOptions = computed(() =>
  RENT_TERMS.map((value) => ({ value, label: t(`listings.rentTerm.${value}`) })),
)
const wishOptions = computed(() =>
  WISHES.map((value) => ({ value, label: t(`listings.wishes.${value}`) })),
)

const today = toDateOnly(new Date())
const lastMoveInDate = toDateOnly(new Date(Date.now() + MAX_MOVE_IN_DAYS * 24 * 60 * 60_000))

const onSubmit = form.submit(props.save)
</script>

<template>
  <form class="form" novalidate @submit="onSubmit">
    <section class="form__section">
      <h2>{{ t('listings.form.sectionWhere') }}</h2>
      <ChipSelect
        v-model="city"
        :label="t('listings.fields.city')"
        :options="cityOptions"
        :error="fieldMessage(form.errors.value.city)"
      />
      <MultiChipSelect
        v-model="districts"
        :label="t('listings.fields.districts')"
        :hint="t('listings.fields.districtsHint')"
        :options="districtOptions"
        :error="fieldMessage(form.errors.value.districts)"
      />
    </section>

    <section class="form__section">
      <h2>{{ t('listings.form.sectionBudget') }}</h2>
      <BudgetRange
        v-model:min="budgetMinText"
        v-model:max="budgetMaxText"
        v-model:currency="currency"
        :label="t('listings.fields.budget')"
        :min-error="fieldMessage(form.errors.value.budgetMin)"
        :max-error="fieldMessage(form.errors.value.budgetMax)"
        @blur-min="budgetMinAttrs.onBlur"
        @blur-max="budgetMaxAttrs.onBlur"
      />
    </section>

    <section class="form__section">
      <h2>{{ t('listings.form.sectionApartment') }}</h2>
      <MultiChipSelect
        v-model="rooms"
        :label="t('listings.fields.rooms')"
        :options="roomOptions"
        :error="fieldMessage(form.errors.value.rooms)"
      />
      <div class="form__row">
        <BaseInput
          v-model="moveInDate"
          v-bind="moveInAttrs"
          type="date"
          :label="t('listings.fields.moveInDate')"
          :min="today"
          :max="lastMoveInDate"
          :error="fieldMessage(form.errors.value.moveInDate)"
        />
        <ChipSelect
          v-model="rentTerm"
          :label="t('listings.fields.rentTerm')"
          :options="termOptions"
          :error="fieldMessage(form.errors.value.rentTerm)"
        />
      </div>
    </section>

    <section class="form__section">
      <h2>{{ t('listings.form.sectionDetails') }}</h2>
      <MultiChipSelect
        v-model="wishes"
        :label="t('listings.fields.wishes')"
        :options="wishOptions"
      />
      <BaseTextarea
        v-model="description"
        v-bind="descriptionAttrs"
        :label="t('listings.fields.description')"
        :hint="t('listings.fields.descriptionHint')"
        :maxlength="DESCRIPTION_MAX_LENGTH"
        :error="fieldMessage(form.errors.value.description)"
      />
    </section>

    <FormAlert v-if="form.formError.value">{{ errorMessage(form.formError.value) }}</FormAlert>

    <footer class="form__actions">
      <BaseButton type="submit" :loading="form.isSubmitting.value">{{ submitLabel }}</BaseButton>
      <BaseButton variant="ghost" @click="$emit('cancel')">{{
        t('listings.form.cancel')
      }}</BaseButton>
    </footer>
  </form>
</template>

<style scoped>
.form {
  display: grid;
  gap: var(--space-5);
}

.form__section {
  display: grid;
  gap: var(--space-4);
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.form__section h2 {
  font-size: var(--text-lg);
}

.form__row {
  display: grid;
  grid-template-columns: minmax(0, 220px) minmax(0, 1fr);
  gap: var(--space-4);
  align-items: start;
}

.form__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

@media (max-width: 560px) {
  .form__section {
    padding: var(--space-4);
  }

  .form__row {
    grid-template-columns: 1fr;
  }
}
</style>
