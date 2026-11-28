<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import { toApiError } from '@/api/errors'
import AuthCard from '@/components/layout/AuthCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import { useApiForm } from '@/composables/useApiForm'
import { useErrorMessage } from '@/composables/useErrorMessage'
import { landingFor, safeRedirect } from '@/router/access'
import { useAuthStore } from '@/stores/auth'
import { loginSchema } from '@/validation/auth'
import { zodSchema } from '@/validation/zod-schema'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const { errorMessage, fieldMessage } = useErrorMessage()

const { field, submit, errors, isSubmitting, formError } = useApiForm({
  schema: zodSchema(loginSchema),
  initialValues: { email: auth.pendingEmail ?? '' },
})

const [email, emailAttrs] = field('email')
const [password, passwordAttrs] = field('password')

const resending = ref(false)
const resent = ref(false)

const onSubmit = submit(async (values) => {
  resent.value = false
  const user = await auth.login(values)
  await router.replace(
    user.onboardingCompleted
      ? (safeRedirect(route.query.redirect) ?? landingFor(user))
      : landingFor(user),
  )
})

async function resend(): Promise<void> {
  resending.value = true

  try {
    await auth.resendVerification(String(email.value ?? '').trim())
    resent.value = true
  } catch (error) {
    formError.value = toApiError(error).code
  } finally {
    resending.value = false
  }
}
</script>

<template>
  <div class="container">
    <AuthCard :title="t('auth.login.title')" :subtitle="t('auth.login.subtitle')">
      <form class="form" novalidate @submit="onSubmit">
        <BaseInput
          v-model="email"
          v-bind="emailAttrs"
          type="email"
          :label="t('fields.email')"
          autocomplete="email"
          :error="fieldMessage(errors.email)"
        />
        <BaseInput
          v-model="password"
          v-bind="passwordAttrs"
          type="password"
          :label="t('fields.password')"
          autocomplete="current-password"
          :error="fieldMessage(errors.password)"
        />

        <RouterLink class="form__forgot" :to="{ name: 'forgot-password' }">
          {{ t('auth.login.forgot') }}
        </RouterLink>

        <FormAlert v-if="resent" variant="success">{{ t('auth.login.resent') }}</FormAlert>
        <FormAlert v-else-if="formError === 'AUTH_EMAIL_NOT_VERIFIED'" variant="info">
          <p>{{ t('auth.login.notVerified') }}</p>
          <div>
            <BaseButton variant="secondary" :loading="resending" @click="resend">
              {{ t('auth.login.resend') }}
            </BaseButton>
          </div>
        </FormAlert>
        <FormAlert v-else-if="formError">{{ errorMessage(formError) }}</FormAlert>

        <BaseButton type="submit" block :loading="isSubmitting">
          {{ t('auth.login.submit') }}
        </BaseButton>
      </form>

      <template #footer>
        {{ t('auth.login.noAccount') }}
        <RouterLink :to="{ name: 'register' }">{{ t('auth.login.registerLink') }}</RouterLink>
      </template>
    </AuthCard>
  </div>
</template>

<style scoped>
.form {
  display: grid;
  gap: var(--space-4);
}

.form__forgot {
  justify-self: end;
  margin-top: calc(-1 * var(--space-2));
  font-size: var(--text-sm);
}
</style>
