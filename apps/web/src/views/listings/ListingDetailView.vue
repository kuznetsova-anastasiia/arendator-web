<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import { toApiError } from '@/api/errors'
import { listingsApi } from '@/api/listings'
import type { ApiErrorCode, ListingDetails } from '@/api/types'
import StatusBadge from '@/components/listings/StatusBadge.vue'
import TenantCard from '@/components/profile/TenantCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import { useErrorMessage } from '@/composables/useErrorMessage'
import { useListingFormat } from '@/composables/useListingFormat'
import { useDictionariesStore } from '@/stores/dictionaries'

const { t, d } = useI18n()
const route = useRoute()
const router = useRouter()
const dictionaries = useDictionariesStore()
const format = useListingFormat()
const { errorMessage } = useErrorMessage()

const listing = ref<ListingDetails | null>(null)
const error = ref<ApiErrorCode | null>(null)

watch(
  () => route.params.id,
  async (id) => {
    listing.value = null
    error.value = null

    try {
      const [, details] = await Promise.all([dictionaries.load(), listingsApi.get(String(id))])
      listing.value = details
    } catch (caught) {
      error.value = toApiError(caught).code
    }
  },
  { immediate: true },
)

const isOpen = computed(() => ['active', 'paused'].includes(listing.value?.status ?? ''))

function back(): void {
  if (listing.value?.isOwner) {
    void router.push({ name: 'my-requests' })
  } else {
    router.back()
  }
}
</script>

<template>
  <div class="container page">
    <div>
      <BaseButton variant="ghost" @click="back">
        ← {{ listing?.isOwner ? t('listings.detail.back') : t('common.back') }}
      </BaseButton>
    </div>

    <FormAlert v-if="error">
      {{ error === 'NOT_FOUND' ? t('listings.detail.notFound') : errorMessage(error) }}
    </FormAlert>
    <p v-else-if="!listing" class="page__muted">{{ t('common.loading') }}</p>

    <template v-else>
      <FormAlert v-if="listing.isOwner" variant="info">
        <p>{{ t('listings.detail.owner') }}</p>
        <div v-if="isOpen">
          <BaseButton
            variant="secondary"
            :to="{ name: 'listing-edit', params: { id: listing.id } }"
          >
            {{ t('listings.actions.edit') }}
          </BaseButton>
        </div>
      </FormAlert>

      <div class="layout">
        <article class="main">
          <header class="main__header">
            <StatusBadge v-if="listing.isOwner" :status="listing.status" />
            <h1>{{ format.place(listing) }}</h1>
            <p class="main__budget">{{ format.budget(listing) }}</p>
          </header>

          <dl class="facts">
            <div>
              <dt>{{ t('listings.fields.rooms') }}</dt>
              <dd>{{ listing.rooms.map((room) => t(`listings.rooms.${room}`)).join(', ') }}</dd>
            </div>
            <div>
              <dt>{{ t('listings.fields.moveInDate') }}</dt>
              <dd>{{ format.date(listing.moveInDate) }}</dd>
            </div>
            <div>
              <dt>{{ t('listings.fields.rentTerm') }}</dt>
              <dd>{{ t(`listings.rentTerm.${listing.rentTerm}`) }}</dd>
            </div>
          </dl>

          <section v-if="listing.wishes.length" class="block">
            <h2>{{ t('listings.fields.wishes') }}</h2>
            <ul class="wishes">
              <li v-for="wish in listing.wishes" :key="wish">{{ t(`listings.wishes.${wish}`) }}</li>
            </ul>
          </section>

          <section class="block">
            <h2>{{ t('listings.fields.description') }}</h2>
            <p v-if="listing.description" class="block__text">{{ listing.description }}</p>
            <p v-else class="page__muted">{{ t('listings.detail.noDescription') }}</p>
          </section>

          <footer class="main__meta">
            <span>{{
              t('listings.detail.publishedOn', { date: d(new Date(listing.createdAt), 'day') })
            }}</span>
            <span v-if="isOpen">
              {{ t('listings.expiresOn', { date: d(new Date(listing.expiresAt), 'day') }) }}
            </span>
          </footer>
        </article>

        <TenantCard v-if="listing.tenant" :profile="listing.tenant" />
      </div>
    </template>
  </div>
</template>

<style scoped>
.page {
  display: grid;
  gap: var(--space-4);
  max-width: var(--container);
  padding-block: var(--space-6);
}

.page__muted {
  color: var(--color-muted);
}

.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: var(--space-5);
  align-items: start;
}

.main {
  display: grid;
  gap: var(--space-5);
  padding: var(--space-6);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.main__header {
  display: grid;
  justify-items: start;
  gap: var(--space-2);
}

.main__header h1 {
  overflow-wrap: anywhere;
}

.main__budget {
  color: var(--color-primary);
  font-size: var(--text-xl);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.facts {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  gap: var(--space-3);
  margin: 0;
}

.facts div {
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  background: var(--color-sunken);
}

.facts dt {
  color: var(--color-muted);
  font-size: var(--text-xs);
  font-weight: 700;
}

.facts dd {
  margin: 0;
  font-weight: 700;
}

.block {
  display: grid;
  gap: var(--space-2);
}

.block h2 {
  font-size: var(--text-lg);
}

.block__text {
  white-space: pre-line;
  overflow-wrap: anywhere;
}

.wishes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.wishes li {
  padding: var(--space-1) var(--space-3);
  border-radius: 999px;
  background: var(--color-primary-soft);
  color: var(--color-primary);
  font-size: var(--text-sm);
  font-weight: 700;
}

.main__meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-5);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
  color: var(--color-muted);
  font-size: var(--text-sm);
}

@media (max-width: 860px) {
  .layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .main {
    padding: var(--space-5) var(--space-4);
  }
}
</style>
