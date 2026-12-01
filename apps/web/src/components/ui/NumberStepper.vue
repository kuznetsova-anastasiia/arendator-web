<script setup lang="ts">
import { useId } from 'vue'
import { useI18n } from 'vue-i18n'

const props = withDefaults(
  defineProps<{
    label: string
    min?: number
    max?: number
    error?: string
  }>(),
  { min: 0, max: 99, error: undefined },
)

const model = defineModel<number>({ default: 0 })
const { t } = useI18n()
const id = useId()

function change(delta: number): void {
  const current = Number.isFinite(model.value) ? model.value : props.min
  model.value = Math.min(props.max, Math.max(props.min, current + delta))
}

function onInput(event: Event): void {
  const value = Number.parseInt((event.target as HTMLInputElement).value, 10)
  model.value = Number.isNaN(value) ? props.min : Math.min(props.max, Math.max(props.min, value))
}
</script>

<template>
  <div class="stepper" :class="{ 'stepper--invalid': error }">
    <label class="stepper__label" :for="id">{{ label }}</label>
    <div class="stepper__control">
      <button
        type="button"
        class="stepper__button"
        :aria-label="t('common.decrease')"
        :disabled="model <= min"
        @click="change(-1)"
      >
        −
      </button>
      <input
        :id="id"
        class="stepper__input"
        type="number"
        inputmode="numeric"
        :min="min"
        :max="max"
        :value="model"
        :aria-invalid="error ? 'true' : undefined"
        :aria-describedby="error ? `${id}-error` : undefined"
        @change="onInput"
      />
      <button
        type="button"
        class="stepper__button"
        :aria-label="t('common.increase')"
        :disabled="model >= max"
        @click="change(1)"
      >
        +
      </button>
    </div>
    <p v-if="error" :id="`${id}-error`" class="stepper__error" role="alert">{{ error }}</p>
  </div>
</template>

<style scoped>
.stepper {
  display: grid;
  align-content: start;
  gap: var(--space-1);
}

.stepper__label {
  font-size: var(--text-sm);
  font-weight: 600;
}

.stepper__control {
  display: inline-flex;
  align-items: stretch;
  width: max-content;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  overflow: hidden;
}

.stepper--invalid .stepper__control {
  border-color: var(--color-danger);
}

.stepper__button {
  width: 44px;
  border: 0;
  background: transparent;
  color: var(--color-primary);
  font: inherit;
  font-size: var(--text-lg);
  font-weight: 700;
  cursor: pointer;
}

.stepper__button:hover:not(:disabled) {
  background: var(--color-primary-soft);
}

.stepper__button:disabled {
  color: var(--color-border);
  cursor: not-allowed;
}

.stepper__input {
  width: 56px;
  min-height: 44px;
  border: 0;
  border-inline: 1px solid var(--color-border);
  background: transparent;
  color: var(--color-text);
  font: inherit;
  font-weight: 700;
  text-align: center;
  appearance: textfield;
}

.stepper__input::-webkit-inner-spin-button,
.stepper__input::-webkit-outer-spin-button {
  margin: 0;
  appearance: none;
}

.stepper__error {
  color: var(--color-danger);
  font-size: var(--text-sm);
}
</style>
