<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import BaseButton from '@/components/ui/BaseButton.vue'
import { useAuthStore } from '@/stores/auth'

defineProps<{ title: string; text: string }>()

const { t } = useI18n()
const auth = useAuthStore()
</script>

<template>
  <div class="container cabinet">
    <header class="cabinet__header">
      <p class="cabinet__greeting">{{ t('cabinet.greeting', { email: auth.user?.email }) }}</p>
      <h1>{{ title }}</h1>
    </header>
    <section v-if="auth.user && !auth.user.onboardingCompleted" class="cabinet__notice">
      <div>
        <h2>{{ t('cabinet.completeProfile.title') }}</h2>
        <p>
          {{ t(`cabinet.completeProfile.${auth.user.role === 'tenant' ? 'tenant' : 'agent'}`) }}
        </p>
      </div>
      <BaseButton :to="{ name: 'onboarding' }">{{
        t('cabinet.completeProfile.action')
      }}</BaseButton>
    </section>
    <section class="cabinet__panel">
      <span class="cabinet__badge">{{ t('cabinet.soon') }}</span>
      <p>{{ text }}</p>
    </section>
  </div>
</template>

<style scoped>
.cabinet {
  display: grid;
  gap: var(--space-5);
  padding-block: var(--space-7);
}

.cabinet__header {
  display: grid;
  gap: var(--space-2);
}

.cabinet__greeting {
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.cabinet__notice {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  max-width: 640px;
  padding: var(--space-5);
  border-left: 4px solid var(--color-accent);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.cabinet__notice h2 {
  font-size: var(--text-lg);
}

.cabinet__notice p {
  color: var(--color-muted);
}

.cabinet__panel {
  display: grid;
  justify-items: start;
  gap: var(--space-3);
  max-width: 640px;
  padding: var(--space-6);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  color: var(--color-muted);
}

.cabinet__badge {
  padding: var(--space-1) var(--space-3);
  border-radius: 999px;
  background: var(--color-sunken);
  color: var(--color-text);
  font-size: var(--text-xs);
  font-weight: 700;
}
</style>
