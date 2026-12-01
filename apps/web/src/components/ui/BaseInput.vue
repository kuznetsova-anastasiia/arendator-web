<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { useI18n } from 'vue-i18n'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    label: string
    type?: 'text' | 'email' | 'password' | 'tel' | 'date' | 'number'
    hint?: string
    error?: string
    autocomplete?: string
  }>(),
  {
    type: 'text',
    hint: undefined,
    error: undefined,
    autocomplete: undefined,
  },
)

const model = defineModel<string>({ default: '' })
const { t } = useI18n()
const id = useId()
const revealed = ref(false)

const inputType = computed(() =>
  props.type === 'password' && revealed.value ? 'text' : props.type,
)
const describedBy = computed(() => {
  if (props.error) return `${id}-error`
  if (props.hint) return `${id}-hint`
  return undefined
})
</script>

<template>
  <div class="field" :class="{ 'field--invalid': error }">
    <label class="field__label" :for="id">{{ label }}</label>
    <div class="field__control">
      <input
        :id="id"
        v-model="model"
        v-bind="$attrs"
        class="field__input"
        :type="inputType"
        :autocomplete="autocomplete"
        :aria-invalid="error ? 'true' : undefined"
        :aria-describedby="describedBy"
      />
      <button
        v-if="type === 'password'"
        type="button"
        class="field__toggle"
        :aria-label="revealed ? t('fields.hidePassword') : t('fields.showPassword')"
        :aria-pressed="revealed"
        @click="revealed = !revealed"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"
          />
          <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8" />
          <path v-if="revealed" stroke="currentColor" stroke-width="1.8" d="M4 4l16 16" />
        </svg>
      </button>
    </div>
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

.field__label {
  font-size: var(--text-sm);
  font-weight: 600;
}

.field__control {
  position: relative;
}

.field__input {
  width: 100%;
  min-height: 46px;
  padding: 0 var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  transition: border-color 0.15s ease;
}

.field__input[type='password'],
.field__control:has(.field__toggle) .field__input {
  padding-right: 48px;
}

.field__input:hover {
  border-color: var(--color-muted);
}

.field__input:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-soft);
}

.field--invalid .field__input {
  border-color: var(--color-danger);
}

.field--invalid .field__input:focus {
  box-shadow: 0 0 0 3px var(--color-danger-soft);
}

.field__toggle {
  position: absolute;
  top: 50%;
  right: var(--space-2);
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-muted);
  cursor: pointer;
  transform: translateY(-50%);
}

.field__toggle:hover {
  color: var(--color-text);
  background: var(--color-sunken);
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
