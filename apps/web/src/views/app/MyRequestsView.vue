<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { toApiError } from '@/api/errors'
import type { SettableStatus } from '@/api/listings'
import type { ApiErrorCode, Listing } from '@/api/types'
import ListingCard from '@/components/listings/ListingCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import { useErrorMessage } from '@/composables/useErrorMessage'
import { useAuthStore } from '@/stores/auth'
import { useDictionariesStore } from '@/stores/dictionaries'
import { MAX_OPEN_LISTINGS, useListingsStore } from '@/stores/listings'
import { daysUntil } from '@/utils/format'

const EXTEND_WINDOW_DAYS = 7

const { t } = useI18n()
const auth = useAuthStore()
const listings = useListingsStore()
const dictionaries = useDictionariesStore()
const { errorMessage } = useErrorMessage()

const loading = ref(true)
const error = ref<ApiErrorCode | null>(null)
const busy = ref<string | null>(null)
const confirming = ref<string | null>(null)

onMounted(async () => {
  try {
    await Promise.all([dictionaries.load(), listings.load()])
  } catch (caught) {
    error.value = toApiError(caught).code
  } finally {
    loading.value = false
  }
})

function canExtend(listing: Listing): boolean {
  return (
    listing.status === 'expired' ||
    (['active', 'paused'].includes(listing.status) &&
      daysUntil(listing.expiresAt) <= EXTEND_WINDOW_DAYS)
  )
}

async function run(listing: Listing, action: () => Promise<unknown>): Promise<void> {
  busy.value = listing.id
  error.value = null

  try {
    await action()
  } catch (caught) {
    error.value = toApiError(caught).code
  } finally {
    busy.value = null
    confirming.value = null
  }
}

function setStatus(listing: Listing, status: SettableStatus): Promise<void> {
  return run(listing, () => listings.setStatus(listing.id, status))
}

function extend(listing: Listing): Promise<void> {
  return run(listing, () => listings.extend(listing.id))
}
</script>

<template>
  <div class="container page">
    <header class="page__header">
      <div>
        <p class="page__muted">{{ t('cabinet.greeting', { email: auth.user?.email }) }}</p>
        <h1>{{ t('listings.myTitle') }}</h1>
      </div>
      <BaseButton
        v-if="auth.user?.onboardingCompleted && listings.canCreate"
        :to="{ name: 'listing-new' }"
      >
        + {{ t('listings.create') }}
      </BaseButton>
    </header>

    <section v-if="auth.user && !auth.user.onboardingCompleted" class="notice">
      <div>
        <h2>{{ t('cabinet.completeProfile.title') }}</h2>
        <p>{{ t('cabinet.completeProfile.tenant') }}</p>
      </div>
      <BaseButton :to="{ name: 'onboarding' }">{{
        t('cabinet.completeProfile.action')
      }}</BaseButton>
    </section>

    <FormAlert v-if="error">{{ errorMessage(error) }}</FormAlert>

    <p v-if="loading" class="page__muted">{{ t('common.loading') }}</p>

    <template v-else>
      <FormAlert v-if="!listings.canCreate" variant="info">
        {{ t('listings.limitReached', { limit: MAX_OPEN_LISTINGS }) }}
      </FormAlert>

      <section v-if="listings.mine.length === 0" class="empty">
        <h2>{{ t('listings.empty.title') }}</h2>
        <p>{{ t('listings.empty.text') }}</p>
        <BaseButton v-if="auth.user?.onboardingCompleted" :to="{ name: 'listing-new' }">
          {{ t('listings.create') }}
        </BaseButton>
      </section>

      <section v-if="listings.open.length" class="group">
        <h2 class="group__title">{{ t('listings.open') }} · {{ listings.open.length }}</h2>
        <ListingCard v-for="listing in listings.open" :key="listing.id" :listing="listing">
          <template v-if="confirming === listing.id">
            <span class="confirm">{{ t('listings.actions.confirmClose') }}</span>
            <BaseButton
              variant="secondary"
              :loading="busy === listing.id"
              @click="setStatus(listing, 'closed')"
            >
              {{ t('listings.actions.confirmYes') }}
            </BaseButton>
            <BaseButton variant="ghost" @click="confirming = null">
              {{ t('listings.actions.confirmNo') }}
            </BaseButton>
          </template>
          <template v-else>
            <BaseButton
              variant="secondary"
              :to="{ name: 'listing-edit', params: { id: listing.id } }"
            >
              {{ t('listings.actions.edit') }}
            </BaseButton>
            <BaseButton
              v-if="listing.status === 'active'"
              variant="ghost"
              :loading="busy === listing.id"
              @click="setStatus(listing, 'paused')"
            >
              {{ t('listings.actions.pause') }}
            </BaseButton>
            <BaseButton
              v-else
              variant="ghost"
              :loading="busy === listing.id"
              @click="setStatus(listing, 'active')"
            >
              {{ t('listings.actions.resume') }}
            </BaseButton>
            <BaseButton
              v-if="canExtend(listing)"
              variant="ghost"
              :loading="busy === listing.id"
              @click="extend(listing)"
            >
              {{ t('listings.actions.extend') }}
            </BaseButton>
            <BaseButton variant="ghost" @click="confirming = listing.id">
              {{ t('listings.actions.close') }}
            </BaseButton>
          </template>
        </ListingCard>
      </section>

      <section v-if="listings.archived.length" class="group">
        <h2 class="group__title">{{ t('listings.archive') }} · {{ listings.archived.length }}</h2>
        <ListingCard v-for="listing in listings.archived" :key="listing.id" :listing="listing">
          <template v-if="listing.status === 'expired'">
            <BaseButton variant="secondary" :loading="busy === listing.id" @click="extend(listing)">
              {{ t('listings.actions.extend') }}
            </BaseButton>
            <BaseButton
              variant="ghost"
              :loading="busy === listing.id"
              @click="setStatus(listing, 'closed')"
            >
              {{ t('listings.actions.close') }}
            </BaseButton>
          </template>
        </ListingCard>
      </section>
    </template>
  </div>
</template>

<style scoped>
.page {
  display: grid;
  gap: var(--space-5);
  max-width: 820px;
  padding-block: var(--space-7);
}

.page__header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4);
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

.group {
  display: grid;
  gap: var(--space-3);
}

.group__title {
  color: var(--color-muted);
  font-size: var(--text-sm);
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.confirm {
  align-self: center;
  font-weight: 700;
}

@media (max-width: 480px) {
  .page {
    padding-block: var(--space-5);
  }
}
</style>
