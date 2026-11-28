<script setup lang="ts">
import { useI18n } from 'vue-i18n'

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
