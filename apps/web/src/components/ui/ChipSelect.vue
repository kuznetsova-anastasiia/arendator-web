<script setup lang="ts" generic="T extends string">
import { useId } from 'vue'

export interface ChipOption<V extends string> {
  value: V
  label: string
}

const props = withDefaults(
  defineProps<{
    label: string
    options: ChipOption<T>[]
    error?: string
    hint?: string
    clearable?: boolean
  }>(),
  { error: undefined, hint: undefined, clearable: false },
)

const model = defineModel<T | undefined | null>()
const id = useId()

function onClick(value: T): void {
  if (props.clearable && model.value === value) {
    model.value = undefined
  }
}
</script>

<template>
  <fieldset
    class="chips"
    :aria-describedby="error ? `${id}-error` : hint ? `${id}-hint` : undefined"
  >
    <legend class="chips__legend">{{ label }}</legend>
    <div class="chips__list">
      <label
        v-for="option in options"
        :key="option.value"
        class="chip"
        :class="{ 'chip--active': model === option.value }"
      >
        <input
          v-model="model"
          class="visually-hidden"
          type="radio"
          :name="id"
          :value="option.value"
          @click="onClick(option.value)"
        />
        {{ option.label }}
      </label>
    </div>
    <p v-if="error" :id="`${id}-error`" class="chips__error" role="alert">{{ error }}</p>
    <p v-else-if="hint" :id="`${id}-hint`" class="chips__hint">{{ hint }}</p>
  </fieldset>
</template>

<style scoped>
.chips {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.chips__legend {
  margin-bottom: var(--space-2);
  padding: 0;
  font-size: var(--text-sm);
  font-weight: 600;
}

.chips__list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.chip {
  display: inline-flex;
  align-items: center;
  min-height: 40px;
  padding: 0 var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: var(--color-surface);
  font-size: var(--text-sm);
  font-weight: 600;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    background-color 0.15s ease;
}

.chip:hover {
  border-color: var(--color-primary);
}

.chip:has(input:focus-visible) {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.chip--active {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.chips__error,
.chips__hint {
  margin-top: var(--space-2);
  font-size: var(--text-sm);
}

.chips__error {
  color: var(--color-danger);
}

.chips__hint {
  color: var(--color-muted);
}
</style>
