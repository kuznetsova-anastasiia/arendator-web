<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { ApiErrorCode } from '@/api/types'
import BaseButton from '@/components/ui/BaseButton.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import StepIndicator from '@/components/ui/StepIndicator.vue'
import { useErrorMessage } from '@/composables/useErrorMessage'

defineProps<{
  subtitle: string
  steps: string[]
  current: number
  isFirst: boolean
  isLast: boolean
  submitting: boolean
  error: ApiErrorCode | null
  draftRestored: boolean
}>()

defineEmits<{ back: []; next: []; skip: [] }>()

const { t } = useI18n()
const { errorMessage } = useErrorMessage()
</script>

<template>
  <div class="container wizard">
    <header class="wizard__header">
      <h1>{{ t('onboarding.title') }}</h1>
      <p class="wizard__subtitle">{{ subtitle }}</p>
    </header>

    <StepIndicator :steps="steps" :current="current" />

    <form class="wizard__card" novalidate @submit.prevent="$emit('next')">
      <FormAlert v-if="draftRestored" variant="info">{{ t('onboarding.draftRestored') }}</FormAlert>
      <h2 class="wizard__step">{{ steps[current] }}</h2>
      <slot />
      <FormAlert v-if="error">{{ errorMessage(error) }}</FormAlert>

      <footer class="wizard__nav">
        <BaseButton v-if="!isFirst" variant="secondary" @click="$emit('back')">
          {{ t('common.back') }}
        </BaseButton>
        <BaseButton type="submit" :loading="submitting">
          {{ isLast ? t('onboarding.finish') : t('onboarding.next') }}
        </BaseButton>
        <button type="button" class="wizard__skip" @click="$emit('skip')">
          {{ t('onboarding.skip') }}
        </button>
      </footer>
    </form>
  </div>
</template>

<style scoped>
.wizard {
  display: grid;
  gap: var(--space-5);
  max-width: 680px;
  padding-block: var(--space-7);
}

.wizard__header {
  display: grid;
  gap: var(--space-2);
}

.wizard__subtitle {
  color: var(--color-muted);
}

.wizard__card {
  display: grid;
  gap: var(--space-5);
  padding: var(--space-6);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.wizard__step {
  font-size: var(--text-lg);
}

.wizard__nav {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
}

.wizard__skip {
  margin-left: auto;
  padding: var(--space-2);
  border: 0;
  background: none;
  color: var(--color-muted);
  font: inherit;
  font-size: var(--text-sm);
  text-decoration: underline;
  cursor: pointer;
}

.wizard__skip:hover {
  color: var(--color-text);
}

@media (max-width: 480px) {
  .wizard {
    padding-block: var(--space-5);
  }

  .wizard__card {
    padding: var(--space-5) var(--space-4);
  }
}
</style>
