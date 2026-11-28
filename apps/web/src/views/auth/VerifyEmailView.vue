<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import { toApiError } from '@/api/errors'
import type { ApiErrorCode } from '@/api/types'
import AuthCard from '@/components/layout/AuthCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import { useErrorMessage } from '@/composables/useErrorMessage'
import { landingFor } from '@/router/access'
import { useAuthStore } from '@/stores/auth'

const REDIRECT_DELAY_MS = 1500

type State = 'loading' | 'success' | 'missing' | 'error'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const { errorMessage } = useErrorMessage()

const state = ref<State>('loading')
const error = ref<ApiErrorCode | null>(null)
let redirectTimer: ReturnType<typeof setTimeout> | undefined

onMounted(async () => {
  const token = typeof route.query.token === 'string' ? route.query.token : ''
  await router.replace({ query: {} })

  if (!token) {
    state.value = 'missing'
    return
  }

  try {
    const user = await auth.verifyEmail(token)
    state.value = 'success'
    redirectTimer = setTimeout(() => {
      void router.replace(landingFor(user))
    }, REDIRECT_DELAY_MS)
  } catch (caught) {
    error.value = toApiError(caught).code
    state.value = 'error'
  }
})

onBeforeUnmount(() => clearTimeout(redirectTimer))
</script>

<template>
  <div class="container">
    <AuthCard :title="t('auth.verify.title')">
      <div class="content" aria-live="polite">
        <p v-if="state === 'loading'" class="content__loading">{{ t('auth.verify.loading') }}</p>
        <FormAlert v-else-if="state === 'success'" variant="success">
          {{ t('auth.verify.success') }}
        </FormAlert>
        <template v-else>
          <FormAlert>
            {{ state === 'missing' ? t('auth.verify.missing') : errorMessage(error) }}
          </FormAlert>
          <p>{{ t('auth.verify.requestNew') }}</p>
          <BaseButton :to="{ name: 'login' }" block>{{ t('auth.verify.toLogin') }}</BaseButton>
        </template>
      </div>
    </AuthCard>
  </div>
</template>

<style scoped>
.content {
  display: grid;
  gap: var(--space-4);
}

.content__loading {
  color: var(--color-muted);
}
</style>
