<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { PageItem } from '@/composables/usePagination'

defineProps<{
  page: number
  items: PageItem[]
  hasPrevious: boolean
  hasNext: boolean
}>()

const emit = defineEmits<{ go: [page: number] }>()

const { t } = useI18n()
</script>

<template>
  <nav v-if="items.length > 0" class="pagination" :aria-label="t('feed.pagination.label')">
    <button
      type="button"
      class="pagination__item pagination__step"
      :disabled="!hasPrevious"
      @click="emit('go', page - 1)"
    >
      ← <span class="pagination__step-text">{{ t('feed.pagination.previous') }}</span>
    </button>

    <template v-for="(item, index) in items" :key="`${item}-${index}`">
      <span v-if="item === 'gap'" class="pagination__gap" aria-hidden="true">…</span>
      <button
        v-else
        type="button"
        class="pagination__item"
        :class="{ 'pagination__item--current': item === page }"
        :aria-current="item === page ? 'page' : undefined"
        :aria-label="t('feed.pagination.page', { page: item })"
        @click="item !== page && emit('go', item)"
      >
        {{ item }}
      </button>
    </template>

    <button
      type="button"
      class="pagination__item pagination__step"
      :disabled="!hasNext"
      @click="emit('go', page + 1)"
    >
      <span class="pagination__step-text">{{ t('feed.pagination.next') }}</span> →
    </button>
  </nav>
</template>

<style scoped>
.pagination {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
}

.pagination__item {
  min-width: 40px;
  height: 40px;
  padding: 0 var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.pagination__item:hover:not(:disabled, .pagination__item--current) {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.pagination__item:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.pagination__item:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.pagination__item--current {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-on-primary);
  cursor: default;
}

.pagination__gap {
  color: var(--color-muted);
}

@media (max-width: 560px) {
  .pagination__step-text {
    display: none;
  }
}
</style>
