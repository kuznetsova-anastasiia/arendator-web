<script setup lang="ts">
import { useField } from 'vee-validate'
import { computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'

import {
  LIVING_WITH,
  type LivingWith,
  OCCUPATIONS,
  type Occupation,
  PET_CHOICES,
  type PetChoice,
  SMOKING,
  type Smoking,
} from '@/api/types'
import BaseInput from '@/components/ui/BaseInput.vue'
import BaseTextarea from '@/components/ui/BaseTextarea.vue'
import ChipSelect from '@/components/ui/ChipSelect.vue'
import MultiChipSelect from '@/components/ui/MultiChipSelect.vue'
import NumberStepper from '@/components/ui/NumberStepper.vue'
import { useErrorMessage } from '@/composables/useErrorMessage'
import { MAX_AGE, MIN_AGE, yearsAgo } from '@/utils/date'
import {
  ABOUT_MAX_LENGTH,
  MAX_PEOPLE,
  NAME_MAX_LENGTH,
  PETS_COMMENT_MAX_LENGTH,
} from '@/validation/profile'

export type TenantSection = 'about' | 'household' | 'more'

const props = defineProps<{ sections: TenantSection[] }>()

const { t } = useI18n()
const { fieldMessage } = useErrorMessage()

const lazy = { validateOnValueUpdate: false }
const name = useField<string>('name', undefined, lazy)
const birthDate = useField<string>('birthDate', undefined, lazy)
const livingWith = useField<LivingWith | undefined>('livingWith')
const peopleCount = useField<number>('peopleCount')
const pets = useField<PetChoice[]>('pets')
const petsComment = useField<string>('petsComment', undefined, lazy)
const smoking = useField<Smoking | undefined>('smoking')
const occupation = useField<Occupation | undefined>('occupation')
const about = useField<string>('about', undefined, lazy)

const show = (section: TenantSection) => props.sections.includes(section)

const options = <T extends string>(values: readonly T[], prefix: string) =>
  computed(() => values.map((value) => ({ value, label: t(`${prefix}.${value}`) })))

const livingWithOptions = options(LIVING_WITH, 'profile.livingWith')
const petsOptions = options(PET_CHOICES, 'profile.pets')
const smokingOptions = options(SMOKING, 'profile.smoking')
const occupationOptions = options(OCCUPATIONS, 'profile.occupation')

const minPeople = computed(() => (livingWith.value.value === 'alone' ? 1 : 2))
const maxPeople = computed(() => (livingWith.value.value === 'alone' ? 1 : MAX_PEOPLE))

watch(
  () => livingWith.value.value,
  (value) => {
    if (!value) return
    const count = peopleCount.value.value ?? 1
    peopleCount.value.value = value === 'alone' ? 1 : Math.min(MAX_PEOPLE, Math.max(2, count))
  },
)
</script>

<template>
  <div class="fields">
    <section v-if="show('about')" class="fields__group">
      <BaseInput
        v-model="name.value.value"
        :label="t('profile.fields.name')"
        autocomplete="given-name"
        :maxlength="NAME_MAX_LENGTH"
        :error="fieldMessage(name.errorMessage.value)"
        @blur="name.handleBlur"
      />
      <BaseInput
        v-model="birthDate.value.value"
        type="date"
        :label="t('profile.fields.birthDate')"
        :hint="t('profile.fields.birthDateHint')"
        autocomplete="bday"
        :min="yearsAgo(MAX_AGE)"
        :max="yearsAgo(MIN_AGE)"
        :error="fieldMessage(birthDate.errorMessage.value)"
        @blur="birthDate.handleBlur"
      />
    </section>

    <section v-if="show('household')" class="fields__group">
      <ChipSelect
        v-model="livingWith.value.value"
        :label="t('profile.fields.livingWith')"
        :options="livingWithOptions"
        :error="fieldMessage(livingWith.errorMessage.value)"
      />
      <NumberStepper
        v-model="peopleCount.value.value"
        :label="t('profile.fields.peopleCount')"
        :min="minPeople"
        :max="maxPeople"
        :error="fieldMessage(peopleCount.errorMessage.value)"
      />
      <MultiChipSelect
        v-model="pets.value.value"
        :label="t('profile.fields.pets')"
        :hint="t('profile.fields.petsHint')"
        :options="petsOptions"
        exclusive="none"
        :error="fieldMessage(pets.errorMessage.value)"
      />
      <BaseInput
        v-if="pets.value.value?.includes('other')"
        v-model="petsComment.value.value"
        :label="t('profile.fields.petsComment')"
        :maxlength="PETS_COMMENT_MAX_LENGTH"
        :error="fieldMessage(petsComment.errorMessage.value)"
        @blur="petsComment.handleBlur"
      />
      <ChipSelect
        v-model="smoking.value.value"
        :label="t('profile.fields.smoking')"
        :options="smokingOptions"
        :error="fieldMessage(smoking.errorMessage.value)"
      />
    </section>

    <section v-if="show('more')" class="fields__group">
      <ChipSelect
        v-model="occupation.value.value"
        :label="t('profile.fields.occupation')"
        :hint="t('profile.fields.optional')"
        :options="occupationOptions"
        clearable
        :error="fieldMessage(occupation.errorMessage.value)"
      />
      <BaseTextarea
        v-model="about.value.value"
        :label="t('profile.fields.about')"
        :hint="t('profile.fields.aboutTenantHint')"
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
