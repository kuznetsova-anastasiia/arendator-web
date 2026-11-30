<script setup lang="ts">
import { useId } from 'vue'
import { useI18n } from 'vue-i18n'

import { CURRENCIES, type Currency } from '@/api/types'

withDefaults(
  defineProps<{
    label: string
    minError?: string
    maxError?: string
  }>(),
  { minError: undefined, maxError: undefined },
)

const min = defineModel<string | number>('min', { default: '' })
const max = defineModel<string | number>('max', { default: '' })
const currency = defineModel<Currency>('currency', { default: 'UAH' })

const emit = defineEmits<{ blurMin: []; blurMax: [] }>()

const { t } = useI18n()
const id = useId()

const symbols: Record<Currency, string> = { UAH: '₴', USD: '$' }

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '').slice(0, 7)
}
</script>

<template>
  <fieldset class="budget">
    <legend class="budget__legend">{{ label }}</legend>
    <div class="budget__row">
      <div class="budget__field" :class="{ 'budget__field--invalid': minError }">
        <label :for="`${id}-min`">{{ t('listings.form.from') }}</label>
        <input
          :id="`${id}-min`"
          :value="min"
          inputmode="numeric"
          autocomplete="off"
          :aria-invalid="minError ? 'true' : undefined"
          :aria-describedby="minError ? `${id}-min-error` : undefined"
          @input="min = digitsOnly(($event.target as HTMLInputElement).value)"
          @blur="emit('blurMin')"
        />
      </div>
      <span class="budget__dash" aria-hidden="true">–</span>
      <div class="budget__field" :class="{ 'budget__field--invalid': maxError }">
        <label :for="`${id}-max`">{{ t('listings.form.to') }}</label>
        <input
          :id="`${id}-max`"
          :value="max"
          inputmode="numeric"
          autocomplete="off"
          :aria-invalid="maxError ? 'true' : undefined"
          :aria-describedby="maxError ? `${id}-max-error` : undefined"
          @input="max = digitsOnly(($event.target as HTMLInputElement).value)"
          @blur="emit('blurMax')"
        />
      </div>
      <div class="budget__currency" role="radiogroup" :aria-label="t('listings.form.currency')">
        <label
          v-for="code in CURRENCIES"
          :key="code"
          class="budget__code"
          :class="{ 'budget__code--active': currency === code }"
        >
          <input v-model="currency" class="visually-hidden" type="radio" :name="id" :value="code" />
          {{ symbols[code] }} {{ code }}
        </label>
      </div>
    </div>
    <p v-if="minError" :id="`${id}-min-error`" class="budget__error" role="alert">
      {{ minError }}
    </p>
    <p v-else-if="maxError" :id="`${id}-max-error`" class="budget__error" role="alert">
      {{ maxError }}
    </p>
  </fieldset>
</template>

<style scoped>
.budget {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.budget__legend {
  margin-bottom: var(--space-2);
  padding: 0;
  font-size: var(--text-sm);
  font-weight: 600;
}

.budget__row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--space-2) var(--space-3);
}

.budget__field {
  display: grid;
  gap: var(--space-1);
  flex: 1 1 120px;
  min-width: 0;
}

.budget__field label {
  color: var(--color-muted);
  font-size: var(--text-xs);
  font-weight: 700;
}

.budget__field input {
  width: 100%;
  min-height: 46px;
  padding: 0 var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-variant-numeric: tabular-nums;
}

.budget__field input:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-soft);
}

.budget__field--invalid input {
  border-color: var(--color-danger);
}

.budget__dash {
  padding-bottom: var(--space-3);
  color: var(--color-muted);
}

.budget__currency {
  display: inline-flex;
  padding: 3px;
  border-radius: var(--radius-md);
  background: var(--color-sunken);
}

.budget__code {
  display: inline-flex;
  align-items: center;
  min-height: 40px;
  padding: 0 var(--space-3);
  border-radius: var(--radius-sm);
  color: var(--color-muted);
  font-size: var(--text-sm);
  font-weight: 700;
  cursor: pointer;
}

.budget__code:has(input:focus-visible) {
  outline: 2px solid var(--color-focus);
}

.budget__code--active {
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: 0 1px 2px rgb(21 33 28 / 12%);
}

.budget__error {
  margin-top: var(--space-2);
  color: var(--color-danger);
  font-size: var(--text-sm);
}
</style>
