<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import { toApiError } from '@/api/errors'
import { type ApiErrorCode, FEED_SORTS, type FeedSort } from '@/api/types'
import FeedFilters from '@/components/feed/FeedFilters.vue'
import ListingCard from '@/components/listings/ListingCard.vue'
import TenantSummary from '@/components/listings/TenantSummary.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BasePagination from '@/components/ui/BasePagination.vue'
import ChipSelect from '@/components/ui/ChipSelect.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import { toFeedParams, useFeedFilters } from '@/composables/useFeedFilters'
import { useErrorMessage } from '@/composables/useErrorMessage'
import { usePagination } from '@/composables/usePagination'
import { useAuthStore } from '@/stores/auth'
import { useDictionariesStore } from '@/stores/dictionaries'
import { useFeedStore } from '@/stores/feed'

const { t } = useI18n()
const auth = useAuthStore()
const feed = useFeedStore()
const dictionaries = useDictionariesStore()
const { errorMessage } = useErrorMessage()

const { filters, activeCount, update, reset } = useFeedFilters()
const pagination = usePagination(() => feed.result?.pageCount ?? 0)

const ready = ref(false)
const dictionaryError = ref<ApiErrorCode | null>(null)
const filtersOpen = ref(false)

const sortOptions = computed(() =>
  FEED_SORTS.map((value) => ({ value, label: t(`feed.sort.${value}`) })),
)

const params = computed(() =>
  ready.value ? toFeedParams(filters.value, pagination.page.value, dictionaries.cities) : null,
)

onMounted(async () => {
  try {
    await dictionaries.load()
  } catch (caught) {
    dictionaryError.value = toApiError(caught).code
  } finally {
    ready.value = true
  }
})

watch(
  () => (params.value ? JSON.stringify(params.value) : null),
  () => {
    if (params.value) {
      void feed.load(params.value)
    }
  },
)

watch(
  () => feed.result,
  (result) => {
    if (result && result.pageCount > 0 && pagination.page.value > result.pageCount) {
      void pagination.goTo(result.pageCount, true)
    }
  },
)

function setSort(sort: FeedSort | null | undefined): void {
  void update({ sort: sort && sort !== 'newest' ? sort : undefined })
}

const error = computed(() => feed.error ?? dictionaryError.value)
const items = computed(() => feed.result?.items ?? [])
const initialLoading = computed(() => !feed.result && (feed.loading || !ready.value))
</script>

<template>
  <div class="container page">
    <header class="page__header">
      <p class="page__muted">{{ t('cabinet.greeting', { email: auth.user?.email }) }}</p>
      <h1>{{ t('feed.title') }}</h1>
      <p class="page__muted">{{ t('feed.subtitle') }}</p>
    </header>

    <section v-if="auth.user && !auth.user.onboardingCompleted" class="notice">
      <div>
        <h2>{{ t('cabinet.completeProfile.title') }}</h2>
        <p>{{ t('cabinet.completeProfile.agent') }}</p>
      </div>
      <BaseButton :to="{ name: 'onboarding' }">{{
        t('cabinet.completeProfile.action')
      }}</BaseButton>
    </section>

    <div class="layout">
      <aside class="layout__filters">
        <button
          type="button"
          class="filters-toggle"
          :aria-expanded="filtersOpen"
          aria-controls="feed-filters"
          @click="filtersOpen = !filtersOpen"
        >
          {{ t('feed.filters') }}
          <span v-if="activeCount" class="filters-toggle__count">{{ activeCount }}</span>
          <span aria-hidden="true">{{ filtersOpen ? '▲' : '▼' }}</span>
        </button>
        <div id="feed-filters" class="panel" :class="{ 'panel--open': filtersOpen }">
          <FeedFilters
            :filters="filters"
            :cities="dictionaries.cities"
            :active-count="activeCount"
            @update="update"
            @reset="reset"
          />
        </div>
      </aside>

      <section class="layout__results" :aria-busy="feed.loading">
        <div class="toolbar">
          <p class="toolbar__count" aria-live="polite">
            <template v-if="feed.result">
              {{ t('feed.found', { n: feed.result.total }, feed.result.total) }}
            </template>
          </p>
          <ChipSelect
            class="toolbar__sort"
            :model-value="filters.sort ?? 'newest'"
            :label="t('feed.fields.sort')"
            :options="sortOptions"
            @update:model-value="setSort"
          />
        </div>

        <FormAlert v-if="error">{{ errorMessage(error) }}</FormAlert>

        <p v-if="initialLoading" class="page__muted">{{ t('common.loading') }}</p>

        <section v-else-if="feed.result && items.length === 0" class="empty">
          <template v-if="activeCount > 0">
            <h2>{{ t('feed.empty.title') }}</h2>
            <p>{{ t('feed.empty.text') }}</p>
            <BaseButton variant="secondary" @click="reset">{{ t('feed.reset') }}</BaseButton>
          </template>
          <template v-else>
            <h2>{{ t('feed.empty.noneTitle') }}</h2>
            <p>{{ t('feed.empty.noneText') }}</p>
          </template>
        </section>

        <div v-else class="list" :class="{ 'list--loading': feed.loading }">
          <ListingCard v-for="listing in items" :key="listing.id" :listing="listing">
            <template #header>
              <TenantSummary v-if="listing.tenant" :profile="listing.tenant" />
            </template>
          </ListingCard>
        </div>

        <BasePagination
          :page="pagination.page.value"
          :items="pagination.items.value"
          :has-previous="pagination.hasPrevious.value"
          :has-next="pagination.hasNext.value"
          @go="pagination.goTo"
        />
      </section>
    </div>
  </div>
</template>

<style scoped>
.page {
  display: grid;
  gap: var(--space-5);
  padding-block: var(--space-7);
}

.page__header {
  display: grid;
  gap: var(--space-1);
}

.page__muted {
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.notice {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-5);
  border-left: 4px solid var(--color-accent);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.notice h2 {
  font-size: var(--text-lg);
}

.notice p {
  color: var(--color-muted);
}

.layout {
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr);
  align-items: start;
  gap: var(--space-6);
}

.layout__filters {
  position: sticky;
  top: var(--space-5);
}

.panel {
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.filters-toggle {
  display: none;
}

.layout__results {
  display: grid;
  gap: var(--space-4);
  min-width: 0;
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-3);
}

.toolbar__count {
  margin: 0;
  font-weight: 700;
}

.list {
  display: grid;
  gap: var(--space-3);
  transition: opacity 0.15s;
}

.list--loading {
  opacity: 0.55;
}

.empty {
  display: grid;
  justify-items: start;
  gap: var(--space-3);
  padding: var(--space-6);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.empty p {
  max-width: 52ch;
  color: var(--color-muted);
}

@media (max-width: 900px) {
  .layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .layout__filters {
    position: static;
  }

  .filters-toggle {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    width: 100%;
    padding: var(--space-3) var(--space-4);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    color: var(--color-text);
    font: inherit;
    font-weight: 700;
    cursor: pointer;
  }

  .filters-toggle span:last-child {
    margin-left: auto;
    color: var(--color-muted);
    font-size: var(--text-xs);
  }

  .filters-toggle__count {
    min-width: 22px;
    padding: 0 var(--space-2);
    border-radius: 999px;
    background: var(--color-primary);
    color: var(--color-on-primary);
    font-size: var(--text-xs);
    text-align: center;
  }

  .panel {
    display: none;
    margin-top: var(--space-2);
  }

  .panel--open {
    display: block;
  }
}
</style>
