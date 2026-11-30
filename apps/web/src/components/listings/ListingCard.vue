<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'

import type { Listing } from '@/api/types'
import { useListingFormat } from '@/composables/useListingFormat'
import { daysUntil } from '@/utils/format'
import StatusBadge from './StatusBadge.vue'

const props = defineProps<{ listing: Listing }>()

const { t, d } = useI18n()
const format = useListingFormat()

const expiresIn = computed(() => daysUntil(props.listing.expiresAt))
const isOpen = computed(() => ['active', 'paused'].includes(props.listing.status))
</script>

<template>
  <article class="card" :class="{ 'card--muted': !isOpen }">
    <header class="card__header">
      <slot name="header">
        <StatusBadge :status="listing.status" />
        <span
          v-if="isOpen"
          class="card__expires"
          :class="{ 'card__expires--soon': expiresIn <= 5 }"
        >
          {{ t('listings.expiresOn', { date: d(new Date(listing.expiresAt), 'day') }) }}
        </span>
      </slot>
    </header>

    <RouterLink class="card__title" :to="{ name: 'listing', params: { id: listing.id } }">
      {{ format.place(listing) }}
    </RouterLink>

    <dl class="card__facts">
      <div>
        <dt>{{ t('listings.fields.budget') }}</dt>
        <dd class="card__budget">{{ format.budget(listing) }}</dd>
      </div>
      <div>
        <dt>{{ t('listings.fields.rooms') }}</dt>
        <dd>{{ format.rooms(listing) }}</dd>
      </div>
      <div>
        <dt>{{ t('listings.fields.moveInDate') }}</dt>
        <dd>{{ format.date(listing.moveInDate) }}</dd>
      </div>
    </dl>

    <footer v-if="$slots.default" class="card__actions">
      <slot />
    </footer>
  </article>
</template>

<style scoped>
.card {
  display: grid;
  gap: var(--space-3);
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.card--muted {
  background: transparent;
}

.card__header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.card__expires {
  color: var(--color-muted);
  font-size: var(--text-xs);
}

.card__expires--soon {
  color: var(--color-warning);
  font-weight: 700;
}

.card__title {
  color: var(--color-text);
  font-size: var(--text-lg);
  font-weight: 800;
  text-decoration: none;
  overflow-wrap: anywhere;
}

.card__title:hover {
  color: var(--color-primary);
}

.card__facts {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-6);
  margin: 0;
}

.card__facts dt {
  color: var(--color-muted);
  font-size: var(--text-xs);
  font-weight: 700;
}

.card__facts dd {
  margin: 0;
  font-weight: 600;
}

.card__budget {
  font-variant-numeric: tabular-nums;
}

.card__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-border);
}
</style>
