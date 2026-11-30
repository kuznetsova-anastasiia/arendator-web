<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { ListingStatus } from '@/api/types'

defineProps<{ status: ListingStatus }>()

const { t } = useI18n()
</script>

<template>
  <span class="badge" :class="`badge--${status}`">{{ t(`listings.status.${status}`) }}</span>
</template>

<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: 2px var(--space-3);
  border-radius: 999px;
  font-size: var(--text-xs);
  font-weight: 700;
  white-space: nowrap;
}

.badge::before {
  content: '';
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: currentColor;
}

.badge--active {
  background: var(--color-success-soft);
  color: var(--color-success);
}

.badge--paused {
  background: var(--color-info-soft);
  color: var(--color-info);
}

.badge--expired {
  background: var(--color-warning-soft);
  color: var(--color-warning);
}

.badge--closed {
  background: var(--color-sunken);
  color: var(--color-muted);
}
</style>
