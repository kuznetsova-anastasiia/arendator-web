<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import { toApiError } from '@/api/errors'
import { listingsApi } from '@/api/listings'
import type { ApiErrorCode, Listing } from '@/api/types'
import ListingForm from '@/components/listings/ListingForm.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import { useErrorMessage } from '@/composables/useErrorMessage'
import { useAuthStore } from '@/stores/auth'
import { useDictionariesStore } from '@/stores/dictionaries'
import { MAX_OPEN_LISTINGS, useListingsStore } from '@/stores/listings'
import { type ListingOutput, toListingPayload } from '@/validation/listing'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const dictionaries = useDictionariesStore()
const listings = useListingsStore()
const { errorMessage } = useErrorMessage()

const id = computed(() => (typeof route.params.id === 'string' ? route.params.id : null))
const listing = ref<Listing | null>(null)
const ready = ref(false)
const error = ref<ApiErrorCode | null>(null)

onMounted(async () => {
  try {
    await dictionaries.load()

    if (id.value) {
      const details = await listingsApi.get(id.value)

      if (!details.isOwner) {
        error.value = 'NOT_FOUND'
        return
      }

      if (!['active', 'paused'].includes(details.status)) {
        error.value = 'LISTING_NOT_EDITABLE'
        return
      }

      listing.value = details
    } else if (!listings.loaded) {
      await listings.load()
    }

    ready.value = true
  } catch (caught) {
    error.value = toApiError(caught).code
  }
})

async function save(values: ListingOutput): Promise<void> {
  const payload = toListingPayload(values)
  const saved = id.value ? await listings.update(id.value, payload) : await listings.create(payload)
  await router.push({ name: 'listing', params: { id: saved.id } })
}

function cancel(): void {
  void router.push(
    id.value ? { name: 'listing', params: { id: id.value } } : { name: 'my-requests' },
  )
}
</script>

<template>
  <div class="container page">
    <header class="page__header">
      <h1>{{ id ? t('listings.form.editTitle') : t('listings.form.createTitle') }}</h1>
      <p class="page__muted">{{ t('listings.form.subtitle') }}</p>
    </header>

    <FormAlert v-if="error">
      {{ error === 'NOT_FOUND' ? t('listings.detail.notFound') : errorMessage(error) }}
    </FormAlert>

    <FormAlert v-else-if="!auth.user?.onboardingCompleted" variant="info">
      <p>{{ t('listings.needProfile') }}</p>
      <div>
        <BaseButton :to="{ name: 'onboarding' }">{{
          t('cabinet.completeProfile.action')
        }}</BaseButton>
      </div>
    </FormAlert>

    <FormAlert v-else-if="!id && ready && !listings.canCreate" variant="info">
      {{ t('listings.limitReached', { limit: MAX_OPEN_LISTINGS }) }}
    </FormAlert>

    <p v-else-if="!ready" class="page__muted">{{ t('common.loading') }}</p>

    <ListingForm
      v-else
      :listing="listing"
      :submit-label="id ? t('listings.form.submitSave') : t('listings.form.submitCreate')"
      :save="save"
      @cancel="cancel"
    />
  </div>
</template>

<style scoped>
.page {
  display: grid;
  gap: var(--space-5);
  max-width: 760px;
  padding-block: var(--space-7);
}

.page__header {
  display: grid;
  gap: var(--space-2);
}

.page__muted {
  color: var(--color-muted);
}

@media (max-width: 480px) {
  .page {
    padding-block: var(--space-5);
  }
}
</style>
