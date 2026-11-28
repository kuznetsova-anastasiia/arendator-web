<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import { toApiError } from '@/api/errors'
import type { ApiErrorCode } from '@/api/types'
import AgentOnboarding from '@/components/profile/AgentOnboarding.vue'
import TenantOnboarding from '@/components/profile/TenantOnboarding.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import { useErrorMessage } from '@/composables/useErrorMessage'
import { useProfileStore } from '@/stores/profile'

const { t } = useI18n()
const profile = useProfileStore()
const { errorMessage } = useErrorMessage()
const error = ref<ApiErrorCode | null>(null)

onMounted(async () => {
  try {
    await profile.load()
  } catch (caught) {
    error.value = toApiError(caught).code
  }
})
</script>

<template>
  <div v-if="error" class="container state">
    <FormAlert>{{ errorMessage(error) }}</FormAlert>
  </div>
  <p v-else-if="!profile.me" class="container state">{{ t('common.loading') }}</p>
  <TenantOnboarding v-else-if="profile.me.role === 'tenant'" :me="profile.me" />
  <AgentOnboarding v-else :me="profile.me" />
</template>

<style scoped>
.state {
  padding-block: var(--space-7);
  color: var(--color-muted);
}
</style>
