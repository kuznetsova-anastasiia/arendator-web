<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import { authApi } from '@/api/auth'
import AuthCard from '@/components/layout/AuthCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import { useApiForm } from '@/composables/useApiForm'
import { useErrorMessage } from '@/composables/useErrorMessage'
import { resetPasswordSchema } from '@/validation/auth'
import { zodSchema } from '@/validation/zod-schema'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const { errorMessage, fieldMessage } = useErrorMessage()

const token = typeof route.query.token === 'string' ? route.query.token : ''
const done = ref(false)

const { field, submit, errors, isSubmitting, formError } = useApiForm({
  schema: zodSchema(resetPasswordSchema),
})

const [password, passwordAttrs] = field('password')
const [passwordConfirm, passwordConfirmAttrs] = field('passwordConfirm')

onMounted(() => {
  if (route.query.token) {
    void router.replace({ query: {} })
  }
})

const onSubmit = submit(async (values) => {
  await authApi.resetPassword(token, values.password)
  done.value = true
})
</script>

<template>
  <div class="container">
    <AuthCard
      :title="t('auth.reset.title')"
      :subtitle="done ? undefined : t('auth.reset.subtitle')"
    >
      <div v-if="done" class="form">
        <FormAlert variant="success">{{ t('auth.reset.success') }}</FormAlert>
        <BaseButton :to="{ name: 'login' }" block>{{ t('auth.reset.toLogin') }}</BaseButton>
      </div>

      <div v-else-if="!token" class="form">
        <FormAlert>{{ t('auth.reset.missing') }}</FormAlert>
        <BaseButton :to="{ name: 'forgot-password' }" variant="secondary" block>
          {{ t('auth.reset.requestNew') }}
        </BaseButton>
      </div>

      <form v-else class="form" novalidate @submit="onSubmit">
        <BaseInput
          v-model="password"
          v-bind="passwordAttrs"
          type="password"
          :label="t('fields.newPassword')"
          :hint="t('fields.passwordHint')"
          autocomplete="new-password"
          :error="fieldMessage(errors.password)"
        />
        <BaseInput
          v-model="passwordConfirm"
          v-bind="passwordConfirmAttrs"
          type="password"
          :label="t('fields.passwordConfirm')"
          autocomplete="new-password"
          :error="fieldMessage(errors.passwordConfirm)"
        />
        <FormAlert v-if="formError">
          {{ errorMessage(formError) }}
          <RouterLink v-if="formError === 'AUTH_INVALID_TOKEN'" :to="{ name: 'forgot-password' }">
            {{ t('auth.reset.requestNew') }}
          </RouterLink>
        </FormAlert>
        <BaseButton type="submit" block :loading="isSubmitting">
          {{ t('auth.reset.submit') }}
        </BaseButton>
      </form>
    </AuthCard>
  </div>
</template>

<style scoped>
.form {
  display: grid;
  gap: var(--space-4);
}
</style>
