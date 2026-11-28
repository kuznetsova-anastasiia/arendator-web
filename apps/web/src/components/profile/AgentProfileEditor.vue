<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

import type { Me } from '@/api/types'
import BaseButton from '@/components/ui/BaseButton.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import { useApiForm } from '@/composables/useApiForm'
import { useErrorMessage } from '@/composables/useErrorMessage'
import { useProfileStore } from '@/stores/profile'
import { agentInitialValues, agentProfileSchema, toAgentPayload } from '@/validation/profile'
import { zodSchema } from '@/validation/zod-schema'
import AgentProfileFields from './AgentProfileFields.vue'

const props = defineProps<{ me: Me }>()

const { t } = useI18n()
const { errorMessage } = useErrorMessage()
const profile = useProfileStore()
const saved = ref(false)

const form = useApiForm({
  schema: zodSchema(agentProfileSchema),
  initialValues: agentInitialValues(props.me),
})

const save = form.submit(async (values) => {
  saved.value = false
  const me = await profile.save(toAgentPayload(values, props.me.role))
  form.resetForm({ values: agentInitialValues(me) })
  saved.value = true
})
</script>

<template>
  <form class="editor" novalidate @submit="save">
    <AgentProfileFields :sections="['contacts', 'more']" :role="me.role" />
    <FormAlert v-if="form.formError.value">{{ errorMessage(form.formError.value) }}</FormAlert>
    <FormAlert v-else-if="saved && !form.meta.value.dirty" variant="success">
      {{ t('profile.saved') }}
    </FormAlert>
    <div>
      <BaseButton type="submit" :loading="form.isSubmitting.value">{{
        t('profile.save')
      }}</BaseButton>
    </div>
  </form>
</template>

<style scoped>
.editor {
  display: grid;
  gap: var(--space-5);
}
</style>
