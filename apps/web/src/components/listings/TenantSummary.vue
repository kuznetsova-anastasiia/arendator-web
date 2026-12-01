<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import type { PublicProfile } from '@/api/types'
import UserAvatar from '@/components/ui/UserAvatar.vue'
import { petNames } from '@/composables/useProfileFacts'

const props = defineProps<{ profile: PublicProfile }>()

const { t } = useI18n()

const facts = computed(() => {
  const tenant = props.profile.tenant

  if (!tenant) {
    return ''
  }

  return [
    t(`profile.livingWith.${tenant.livingWith}`),
    t('feed.people', { n: tenant.peopleCount }, tenant.peopleCount),
    tenant.pets.length === 0
      ? t('feed.noPets')
      : t(
          'feed.withPets',
          {
            pets: petNames(tenant.pets, tenant.petsComment, t)
              .map((name) => name.toLowerCase())
              .join(', '),
          },
          tenant.pets.length,
        ),
  ].join(' · ')
})
</script>

<template>
  <RouterLink class="summary" :to="{ name: 'public-profile', params: { id: profile.id } }">
    <UserAvatar :src="profile.avatarUrl" :name="profile.name" :size="36" />
    <span class="summary__text">
      <span class="summary__name">{{ profile.name }}</span>
      <span v-if="facts" class="summary__facts">{{ facts }}</span>
    </span>
  </RouterLink>
</template>

<style scoped>
.summary {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
  color: inherit;
  text-decoration: none;
}

.summary__text {
  display: grid;
  min-width: 0;
}

.summary__name {
  font-weight: 700;
}

.summary:hover .summary__name {
  color: var(--color-primary);
}

.summary__facts {
  color: var(--color-muted);
  font-size: var(--text-xs);
  overflow-wrap: anywhere;
}
</style>
