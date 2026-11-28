<script setup lang="ts">
import { useId } from 'vue'
import { useI18n } from 'vue-i18n'

import { ROLES, type Role } from '@/api/types'

defineProps<{
  label: string
  error?: string
}>()

const model = defineModel<Role | undefined>()
const { t } = useI18n()
const id = useId()

const icons: Record<Role, string> = {
  tenant: 'M4 11 12 4l8 7v9h-5v-6H9v6H4z',
  realtor: 'M7 4h10v4H7zM5 8h14v12H5zM9 12h6M9 16h4',
  owner: 'M14 10a4 4 0 1 0-3.9 3.1L4 19v1h3v-2h2v-2h2l1.9-1.9',
}
</script>

<template>
  <fieldset class="roles" :aria-describedby="error ? `${id}-error` : undefined">
    <legend class="roles__legend">{{ label }}</legend>
    <div class="roles__grid">
      <label
        v-for="role in ROLES"
        :key="role"
        class="role"
        :class="{ 'role--active': model === role }"
      >
        <input v-model="model" class="visually-hidden" type="radio" :name="id" :value="role" />
        <svg class="role__icon" viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
          <path
            :d="icons[role]"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linejoin="round"
          />
        </svg>
        <span class="role__title">{{ t(`auth.register.roles.${role}.title`) }}</span>
        <span class="role__text">{{ t(`auth.register.roles.${role}.text`) }}</span>
      </label>
    </div>
    <p v-if="error" :id="`${id}-error`" class="roles__error" role="alert">{{ error }}</p>
  </fieldset>
</template>

<style scoped>
.roles {
  margin: 0;
  padding: 0;
  border: 0;
  min-width: 0;
}

.roles__legend {
  margin-bottom: var(--space-2);
  padding: 0;
  font-size: var(--text-sm);
  font-weight: 600;
}

.roles__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-3);
}

.role {
  display: grid;
  align-content: start;
  gap: var(--space-1);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    background-color 0.15s ease;
}

.role:hover {
  border-color: var(--color-primary);
}

.role:has(input:focus-visible) {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.role--active {
  border-color: var(--color-primary);
  background: var(--color-primary-soft);
  box-shadow: inset 0 0 0 1px var(--color-primary);
}

.role__icon {
  color: var(--color-primary);
  margin-bottom: var(--space-1);
}

.role__title {
  font-weight: 700;
  font-size: var(--text-sm);
}

.role__text {
  color: var(--color-muted);
  font-size: var(--text-xs);
  line-height: 1.4;
}

.roles__error {
  margin-top: var(--space-2);
  color: var(--color-danger);
  font-size: var(--text-sm);
}

@media (max-width: 560px) {
  .roles__grid {
    grid-template-columns: 1fr;
  }

  .role {
    grid-template-columns: auto 1fr;
    column-gap: var(--space-3);
  }

  .role__icon {
    grid-row: span 2;
    margin: 0;
  }
}
</style>
