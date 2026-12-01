<script setup lang="ts">
import { computed, useId } from 'vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    label: string
    maxlength: number
    rows?: number
    hint?: string
    error?: string
  }>(),
  { rows: 4, hint: undefined, error: undefined },
)

const model = defineModel<string | null | undefined>({ default: '' })
const id = useId()
const length = computed(() => (model.value ?? '').length)
const nearLimit = computed(() => length.value > props.maxlength * 0.9)
</script>

<template>
  <div class="field" :class="{ 'field--invalid': error }">
    <div class="field__top">
      <label class="field__label" :for="id">{{ label }}</label>
      <span
        class="field__counter"
        :class="{ 'field__counter--near': nearLimit }"
        aria-hidden="true"
      >
        {{ length }}/{{ maxlength }}
      </span>
    </div>
    <textarea
      :id="id"
      v-model="model"
      v-bind="$attrs"
      class="field__input"
      :rows="rows"
      :maxlength="maxlength"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="error ? `${id}-error` : hint ? `${id}-hint` : undefined"
    />
    <p v-if="error" :id="`${id}-error`" class="field__error" role="alert">{{ error }}</p>
    <p v-else-if="hint" :id="`${id}-hint`" class="field__hint">{{ hint }}</p>
  </div>
</template>

<style scoped>
.field {
  display: grid;
  align-content: start;
  gap: var(--space-1);
}

.field__top {
  display: flex;
  justify-content: space-between;
  gap: var(--space-3);
}

.field__label {
  font-size: var(--text-sm);
  font-weight: 600;
}

.field__counter {
  color: var(--color-muted);
  font-size: var(--text-xs);
  font-variant-numeric: tabular-nums;
}

.field__counter--near {
  color: var(--color-accent);
  font-weight: 700;
}

.field__input {
  width: 100%;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  line-height: 1.5;
  resize: vertical;
}

.field__input:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-soft);
}

.field--invalid .field__input {
  border-color: var(--color-danger);
}

.field__error,
.field__hint {
  font-size: var(--text-sm);
}

.field__error {
  color: var(--color-danger);
}

.field__hint {
  color: var(--color-muted);
}
</style>
