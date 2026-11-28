<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import BaseButton from '@/components/ui/BaseButton.vue'

const { t } = useI18n()
</script>

<template>
  <div class="container not-found">
    <p class="not-found__code" aria-hidden="true">404</p>
    <h1>{{ t('notFound.title') }}</h1>
    <p class="not-found__text">{{ t('notFound.text') }}</p>
    <BaseButton :to="{ name: 'home' }">{{ t('notFound.back') }}</BaseButton>
  </div>
</template>

<style scoped>
.not-found {
  display: grid;
  justify-items: start;
  gap: var(--space-4);
  padding-block: var(--space-8);
}

.not-found__code {
  color: var(--color-primary);
  font-size: var(--text-2xl);
  font-weight: 800;
}

.not-found__text {
  color: var(--color-muted);
}
</style>
