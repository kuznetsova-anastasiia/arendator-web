<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'

import { authApi } from '@/api/auth'
import AuthCard from '@/components/layout/AuthCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import { useApiForm } from '@/composables/useApiForm'
import { useErrorMessage } from '@/composables/useErrorMessage'
import { emailSchema } from '@/validation/auth'
import { zodSchema } from '@/validation/zod-schema'

const { t } = useI18n()
const { errorMessage, fieldMessage } = useErrorMessage()
const sent = ref(false)

const { field, submit, errors, isSubmitting, formError } = useApiForm({
  schema: zodSchema(emailSchema),
})

const [email, emailAttrs] = field('email')

const onSubmit = submit(async (values) => {
  await authApi.forgotPassword(values.email)
  sent.value = true
})
</script>

<template>
  <div class="container">
    <AuthCard :title="t('auth.forgot.title')" :subtitle="t('auth.forgot.subtitle')">
      <FormAlert v-if="sent" variant="success">{{ t('auth.forgot.sent') }}</FormAlert>
      <form v-else class="form" novalidate @submit="onSubmit">
        <BaseInput
          v-model="email"
          v-bind="emailAttrs"
          type="email"
          :label="t('fields.email')"
          autocomplete="email"
          :error="fieldMessage(errors.email)"
        />
        <FormAlert v-if="formError">{{ errorMessage(formError) }}</FormAlert>
        <BaseButton type="submit" block :loading="isSubmitting">
          {{ t('auth.forgot.submit') }}
        </BaseButton>
      </form>

      <template #footer>
        <RouterLink :to="{ name: 'login' }">{{ t('auth.forgot.back') }}</RouterLink>
      </template>
    </AuthCard>
  </div>
</template>

<style scoped>
.form {
  display: grid;
  gap: var(--space-4);
}
</style>
