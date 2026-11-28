<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { RouterLink, useRoute, useRouter } from 'vue-router'

import { ROLES, type Role } from '@/api/types'
import AuthCard from '@/components/layout/AuthCard.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseInput from '@/components/ui/BaseInput.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import RolePicker from '@/components/ui/RolePicker.vue'
import { useApiForm } from '@/composables/useApiForm'
import { useErrorMessage } from '@/composables/useErrorMessage'
import { currentLocale } from '@/i18n'
import { useAuthStore } from '@/stores/auth'
import { registerSchema, type RegisterValues } from '@/validation/auth'
import { zodSchema } from '@/validation/zod-schema'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const { errorMessage, fieldMessage } = useErrorMessage()

const queryRole = route.query.role
const initialRole = ROLES.find((role) => role === queryRole) as Role | undefined

const { defineField, field, submit, errors, isSubmitting, formError } = useApiForm({
  schema: zodSchema(registerSchema),
  initialValues: { role: initialRole } as Partial<RegisterValues>,
})

const [role] = defineField('role')
const [email, emailAttrs] = field('email')
const [password, passwordAttrs] = field('password')
const [passwordConfirm, passwordConfirmAttrs] = field('passwordConfirm')

const onSubmit = submit(async (values) => {
  await auth.register({
    email: values.email,
    password: values.password,
    role: values.role,
    locale: currentLocale(),
  })
  await router.push({ name: 'check-email' })
})
</script>

<template>
  <div class="container">
    <AuthCard :title="t('auth.register.title')" :subtitle="t('auth.register.subtitle')" wide>
      <form class="form" novalidate @submit="onSubmit">
        <RolePicker
          v-model="role"
          :label="t('auth.register.roleLabel')"
          :error="fieldMessage(errors.role)"
        />

        <BaseInput
          v-model="email"
          v-bind="emailAttrs"
          type="email"
          :label="t('fields.email')"
          autocomplete="email"
          :error="fieldMessage(errors.email)"
        />

        <div class="form__row">
          <BaseInput
            v-model="password"
            v-bind="passwordAttrs"
            type="password"
            :label="t('fields.password')"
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
        </div>

        <FormAlert v-if="formError">
          {{ errorMessage(formError) }}
          <RouterLink v-if="formError === 'AUTH_EMAIL_TAKEN'" :to="{ name: 'login' }">
            {{ t('auth.register.loginLink') }}
          </RouterLink>
        </FormAlert>

        <BaseButton type="submit" block :loading="isSubmitting">
          {{ t('auth.register.submit') }}
        </BaseButton>
      </form>

      <template #footer>
        {{ t('auth.register.haveAccount') }}
        <RouterLink :to="{ name: 'login' }">{{ t('auth.register.loginLink') }}</RouterLink>
      </template>
    </AuthCard>
  </div>
</template>

<style scoped>
.form {
  display: grid;
  gap: var(--space-4);
}

.form__row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
}

@media (max-width: 560px) {
  .form__row {
    grid-template-columns: 1fr;
  }
}
</style>
