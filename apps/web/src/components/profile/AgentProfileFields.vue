<script setup lang="ts">
import { useField } from 'vee-validate'
import { useI18n } from 'vue-i18n'

import type { Role } from '@/api/types'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import { useErrorMessage } from '@/composables/useErrorMessage'
import {
  ABOUT_MAX_LENGTH,
  AGENCY_MAX_LENGTH,
  MAX_EXPERIENCE_YEARS,
  NAME_MAX_LENGTH,
} from '@/validation/profile'

export type AgentSection = 'contacts' | 'more'

const props = defineProps<{ sections: AgentSection[]; role: Role }>()

const { t } = useI18n()
const { fieldMessage } = useErrorMessage()

const lazy = { validateOnValueUpdate: false }
const name = useField<string>('name', undefined, lazy)
const phone = useField<string>('phone', undefined, lazy)
const agency = useField<string>('agency', undefined, lazy)
const experienceYears = useField<string>('experienceYears', undefined, lazy)
const about = useField<string>('about', undefined, lazy)

const show = (section: AgentSection) => props.sections.includes(section)
</script>

<template>
  <div class="fields">
    <section v-if="show('contacts')" class="fields__group">
      <BaseInput
        v-model="name.value.value"
        :label="t('profile.fields.name')"
        autocomplete="name"
        :maxlength="NAME_MAX_LENGTH"
        :error="fieldMessage(name.errorMessage.value)"
        @blur="name.handleBlur"
      />
      <BaseInput
        v-model="phone.value.value"
        type="tel"
        :label="t('profile.fields.phone')"
        :hint="t('profile.fields.phoneHint')"
        autocomplete="tel"
        inputmode="tel"
        placeholder="+380"
        :error="fieldMessage(phone.errorMessage.value)"
        @blur="phone.handleBlur"
      />
      <template v-if="role === 'realtor'">
        <BaseInput
          v-model="agency.value.value"
          :label="t('profile.fields.agency')"
          :hint="t('profile.fields.optional')"
          autocomplete="organization"
          :maxlength="AGENCY_MAX_LENGTH"
          :error="fieldMessage(agency.errorMessage.value)"
          @blur="agency.handleBlur"
        />
        <BaseInput
          v-model="experienceYears.value.value"
          type="number"
          inputmode="numeric"
          min="0"
          :max="MAX_EXPERIENCE_YEARS"
          :label="t('profile.fields.experienceYears')"
          :hint="t('profile.fields.optional')"
          :error="fieldMessage(experienceYears.errorMessage.value)"
          @blur="experienceYears.handleBlur"
        />
      </template>
    </section>

    <section v-if="show('more')" class="fields__group">
      <BaseTextarea
        v-model="about.value.value"
        :label="t('profile.fields.about')"
        :hint="t('profile.fields.aboutAgentHint')"
        :maxlength="ABOUT_MAX_LENGTH"
        :error="fieldMessage(about.errorMessage.value)"
        @blur="about.handleBlur"
      />
    </section>
  </div>
</template>

<style scoped>
.fields,
.fields__group {
  display: grid;
  gap: var(--space-5);
}
</style>
