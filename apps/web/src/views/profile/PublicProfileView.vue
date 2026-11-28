<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'

import { toApiError } from '@/api/errors'
import { profileApi } from '@/api/profile'
import type { ApiErrorCode, PublicProfile } from '@/api/types'
import BaseButton from '@/components/ui/BaseButton.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import UserAvatar from '@/components/ui/UserAvatar.vue'
import { useErrorMessage } from '@/composables/useErrorMessage'

const { t, d } = useI18n()
const route = useRoute()
const router = useRouter()
const { errorMessage } = useErrorMessage()

const user = ref<PublicProfile | null>(null)
const error = ref<ApiErrorCode | null>(null)

watch(
  () => route.params.id,
  async (id) => {
    user.value = null
    error.value = null

    try {
      user.value = await profileApi.publicProfile(String(id))
    } catch (caught) {
      error.value = toApiError(caught).code
    }
  },
  { immediate: true },
)

const facts = computed(() => {
  const tenant = user.value?.tenant

  if (tenant) {
    return [
      tenant.ageRange && {
        label: t('profile.public.age'),
        value: t('profile.public.ageValue', { range: tenant.ageRange.replace('-', '–') }),
      },
      { label: t('profile.public.household'), value: t(`profile.livingWith.${tenant.livingWith}`) },
      { label: t('profile.public.people'), value: String(tenant.peopleCount) },
      {
        label: t('profile.public.pets'),
        value: tenant.petsComment ?? t(`profile.pets.${tenant.pets}`),
      },
      { label: t('profile.public.smoking'), value: t(`profile.smoking.${tenant.smoking}`) },
      tenant.occupation && {
        label: t('profile.public.occupation'),
        value: t(`profile.occupation.${tenant.occupation}`),
      },
    ].filter(Boolean) as { label: string; value: string }[]
  }

  const agent = user.value?.agent

  return [
    agent?.agency && { label: t('profile.public.agency'), value: agent.agency },
    agent?.experienceYears != null && {
      label: t('profile.public.experience'),
      value: t('profile.public.experienceValue', { years: agent.experienceYears }),
    },
  ].filter(Boolean) as { label: string; value: string }[]
})

const about = computed(() => user.value?.tenant?.about ?? user.value?.agent?.about ?? null)
</script>

<template>
  <div class="container page">
    <div>
      <BaseButton variant="ghost" @click="router.back()">← {{ t('common.back') }}</BaseButton>
    </div>

    <FormAlert v-if="error">
      {{ error === 'NOT_FOUND' ? t('profile.public.notFound') : errorMessage(error) }}
    </FormAlert>
    <p v-else-if="!user" class="page__muted">{{ t('common.loading') }}</p>

    <article v-else class="card">
      <header class="card__header">
        <UserAvatar :src="user.avatarUrl" :name="user.name" :size="96" />
        <div class="card__title">
          <span class="card__role">{{ t(`roles.${user.role}`) }}</span>
          <h1>{{ user.name }}</h1>
          <p class="page__muted">
            {{ t('profile.memberSince', { date: d(new Date(user.memberSince), 'short') }) }}
          </p>
        </div>
      </header>

      <dl v-if="facts.length" class="facts">
        <div v-for="fact in facts" :key="fact.label" class="fact">
          <dt>{{ fact.label }}</dt>
          <dd>{{ fact.value }}</dd>
        </div>
      </dl>

      <section class="about">
        <h2>{{ t('profile.public.about') }}</h2>
        <p v-if="about" class="about__text">{{ about }}</p>
        <p v-else class="page__muted">{{ t('profile.public.noAbout') }}</p>
      </section>
    </article>
  </div>
</template>

<style scoped>
.page {
  display: grid;
  gap: var(--space-4);
  max-width: 760px;
  padding-block: var(--space-6);
}

.page__muted {
  color: var(--color-muted);
}

.card {
  display: grid;
  gap: var(--space-6);
  padding: var(--space-6);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.card__header {
  display: flex;
  align-items: center;
  gap: var(--space-5);
}

.card__title {
  display: grid;
  gap: var(--space-1);
  min-width: 0;
}

.card__role {
  color: var(--color-primary);
  font-size: var(--text-xs);
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.facts {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
  gap: var(--space-3);
  margin: 0;
}

.fact {
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  background: var(--color-sunken);
}

.fact dt {
  color: var(--color-muted);
  font-size: var(--text-xs);
  font-weight: 700;
}

.fact dd {
  margin: 0;
  font-weight: 700;
}

.about {
  display: grid;
  gap: var(--space-2);
}

.about h2 {
  font-size: var(--text-lg);
}

.about__text {
  white-space: pre-line;
  overflow-wrap: anywhere;
}

@media (max-width: 480px) {
  .card {
    padding: var(--space-5) var(--space-4);
  }

  .card__header {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
