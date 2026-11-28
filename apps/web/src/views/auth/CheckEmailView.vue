<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'

import { toApiError } from '@/api/errors'
import type { ApiErrorCode } from '@/api/types'
import AuthCard from '@/components/layout/AuthCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import { useCountdown } from '@/composables/useCountdown'
import { useErrorMessage } from '@/composables/useErrorMessage'
import { useAuthStore } from '@/stores/auth'

const RESEND_COOLDOWN_SECONDS = 60

const { t } = useI18n()
const auth = useAuthStore()
const { errorMessage } = useErrorMessage()
const cooldown = useCountdown(RESEND_COOLDOWN_SECONDS)

const sending = ref(false)
const resent = ref(false)
const error = ref<ApiErrorCode | null>(null)

onMounted(() => {
  if (auth.pendingEmail) {
    cooldown.start()
  }
})

async function resend(): Promise<void> {
  if (!auth.pendingEmail) return

  sending.value = true
  error.value = null

  try {
    await auth.resendVerification(auth.pendingEmail)
    resent.value = true
    cooldown.start()
  } catch (caught) {
    error.value = toApiError(caught).code
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <div class="container">
    <AuthCard :title="t('auth.checkEmail.title')">
      <div class="content">
        <svg class="content__icon" viewBox="0 0 48 48" width="56" height="56" aria-hidden="true">
          <rect x="4" y="10" width="40" height="28" rx="5" fill="var(--color-primary-soft)" />
          <path
            d="m8 15 16 11 16-11"
            fill="none"
            stroke="var(--color-primary)"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <i18n-t v-if="auth.pendingEmail" keypath="auth.checkEmail.text" tag="p" scope="global">
          <template #email>
            <strong>{{ auth.pendingEmail }}</strong>
          </template>
        </i18n-t>
        <p v-else>{{ t('auth.checkEmail.textNoEmail') }}</p>
        <p class="content__hint">{{ t('auth.checkEmail.hint') }}</p>

        <FormAlert v-if="error">{{ errorMessage(error) }}</FormAlert>
        <FormAlert v-else-if="resent" variant="success">{{
          t('auth.checkEmail.resent')
        }}</FormAlert>

        <BaseButton
          v-if="auth.pendingEmail"
          variant="secondary"
          block
          :loading="sending"
          :disabled="cooldown.isActive.value"
          @click="resend"
        >
          {{
            cooldown.isActive.value
              ? t('auth.checkEmail.resendIn', { seconds: cooldown.remaining.value })
              : t('auth.checkEmail.resend')
          }}
        </BaseButton>
      </div>

      <template #footer>
        <RouterLink :to="{ name: 'login' }">{{ t('auth.checkEmail.back') }}</RouterLink>
      </template>
    </AuthCard>
  </div>
</template>

<style scoped>
.content {
  display: grid;
  gap: var(--space-4);
}

.content__icon {
  justify-self: center;
}

.content__hint {
  color: var(--color-muted);
  font-size: var(--text-sm);
}
</style>
