<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

import type { Me } from '@/api/types'
import AvatarUpload from '@/components/ui/AvatarUpload.vue'
import { useApiForm } from '@/composables/useApiForm'
import { type FormStep, useMultiStepForm } from '@/composables/useMultiStepForm'
import { homeFor } from '@/router/access'
import { useProfileStore } from '@/stores/profile'
import {
  tenantInitialValues,
  tenantProfileSchema,
  type TenantProfileValues,
  toTenantPayload,
} from '@/validation/profile'
import { zodSchema } from '@/validation/zod-schema'
import TenantProfileFields, { type TenantSection } from './TenantProfileFields.vue'
import WizardShell from './WizardShell.vue'

const props = defineProps<{ me: Me }>()

const { t } = useI18n()
const router = useRouter()
const profile = useProfileStore()

const form = useApiForm({
  schema: zodSchema(tenantProfileSchema),
  initialValues: tenantInitialValues(props.me),
})

const steps: FormStep<TenantProfileValues>[] = [
  { id: 'about', fields: ['name', 'birthDate'] },
  { id: 'household', fields: ['livingWith', 'peopleCount', 'pets', 'petsComment', 'smoking'] },
  { id: 'more', fields: ['occupation', 'about'] },
]

const wizard = useMultiStepForm<TenantProfileValues>({
  form,
  steps: () => steps,
  draftKey: `arendator.onboarding.${props.me.id}`,
})

const labels = computed(() => steps.map((step) => t(`onboarding.steps.${step.id}`)))
const section = computed(() => wizard.current.value.id as TenantSection)
const avatarUrl = computed(() => profile.me?.avatarUrl ?? props.me.avatarUrl)

function showFirstError(): void {
  const index = steps.findIndex((step) => step.fields.some((field) => form.errors.value[field]))
  if (index >= 0) wizard.index.value = index
}

const save = form.submit(async (values) => {
  await profile.save(toTenantPayload(values))
  wizard.clearDraft()
  await router.replace(homeFor('tenant'))
}, showFirstError)

async function next(): Promise<void> {
  if (wizard.isLast.value) {
    await save()
  } else {
    await wizard.next()
  }
}

async function skip(): Promise<void> {
  await router.replace(homeFor('tenant'))
}
</script>

<template>
  <WizardShell
    :subtitle="t('onboarding.subtitleTenant')"
    :steps="labels"
    :current="wizard.index.value"
    :is-first="wizard.isFirst.value"
    :is-last="wizard.isLast.value"
    :submitting="form.isSubmitting.value"
    :error="form.formError.value"
    :draft-restored="wizard.hasDraft && wizard.isFirst.value"
    @back="wizard.back"
    @next="next"
    @skip="skip"
  >
    <TenantProfileFields :sections="[section]" />
    <AvatarUpload v-if="section === 'more'" :src="avatarUrl" :name="form.values.name" />
  </WizardShell>
</template>
