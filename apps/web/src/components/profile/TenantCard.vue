<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'

import type { PublicProfile } from '@/api/types'
import UserAvatar from '@/components/ui/UserAvatar.vue'
import { useProfileFacts } from '@/composables/useProfileFacts'

const props = defineProps<{ profile: PublicProfile }>()

const { t } = useI18n()
const { facts, about } = useProfileFacts(() => props.profile)
</script>

<template>
  <aside class="tenant">
    <h2 class="tenant__heading">{{ t('listings.detail.tenant') }}</h2>
    <div class="tenant__who">
      <UserAvatar :src="profile.avatarUrl" :name="profile.name" :size="56" />
      <div>
        <p class="tenant__name">{{ profile.name }}</p>
        <RouterLink :to="{ name: 'public-profile', params: { id: profile.id } }">
          {{ t('listings.detail.openProfile') }}
        </RouterLink>
      </div>
    </div>
    <dl class="tenant__facts">
      <div v-for="fact in facts" :key="fact.label">
        <dt>{{ fact.label }}</dt>
        <dd>{{ fact.value }}</dd>
      </div>
    </dl>
    <p v-if="about" class="tenant__about">{{ about }}</p>
  </aside>
</template>

<style scoped>
.tenant {
  display: grid;
  align-content: start;
  gap: var(--space-4);
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.tenant__heading {
  color: var(--color-muted);
  font-size: var(--text-xs);
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.tenant__who {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.tenant__name {
  font-weight: 800;
}

.tenant__who a {
  font-size: var(--text-sm);
}

.tenant__facts {
  display: grid;
  gap: var(--space-2);
  margin: 0;
}

.tenant__facts div {
  display: flex;
  justify-content: space-between;
  gap: var(--space-3);
  padding-bottom: var(--space-2);
  border-bottom: 1px solid var(--color-border);
  font-size: var(--text-sm);
}

.tenant__facts dt {
  color: var(--color-muted);
}

.tenant__facts dd {
  margin: 0;
  font-weight: 700;
  text-align: right;
}

.tenant__about {
  color: var(--color-text);
  font-size: var(--text-sm);
  white-space: pre-line;
  overflow-wrap: anywhere;
}
</style>
