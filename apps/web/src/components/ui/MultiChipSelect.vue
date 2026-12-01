<script setup lang="ts" generic="T extends string">
import { useId } from 'vue'

import type { ChipOption } from './ChipSelect.vue'

const props = withDefaults(
  defineProps<{
    label: string
    options: ChipOption<T>[]
    error?: string
    hint?: string
    exclusive?: T
  }>(),
  { error: undefined, hint: undefined, exclusive: undefined },
)

const model = defineModel<T[]>({ default: () => [] })
const id = useId()

function toggle(value: T, checked: boolean): void {
  const current = model.value ?? []

  if (!checked) {
    model.value = current.filter((item) => item !== value)
  } else if (value === props.exclusive) {
    model.value = [value]
  } else {
    model.value = [...current.filter((item) => item !== props.exclusive), value]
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
        :class="{ 'chip--active': model?.includes(option.value) }"
      >
        <input
          class="visually-hidden"
          type="checkbox"
          :value="option.value"
          :checked="model?.includes(option.value)"
          @change="toggle(option.value, ($event.target as HTMLInputElement).checked)"
        />
        <svg
          v-if="model?.includes(option.value)"
          class="chip__check"
          viewBox="0 0 16 16"
          width="14"
          height="14"
          aria-hidden="true"
        >
          <path d="m3 8 3.5 3.5L13 5" fill="none" stroke="currentColor" stroke-width="2.2" />
        </svg>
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
  gap: var(--space-1);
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
  background: var(--color-primary-soft);
  color: var(--color-primary);
}

.chip__check {
  flex: none;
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
