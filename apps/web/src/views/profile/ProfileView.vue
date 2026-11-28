<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'

import { toApiError } from '@/api/errors'
import type { ApiErrorCode } from '@/api/types'
import AgentProfileEditor from '@/components/profile/AgentProfileEditor.vue'
import TenantProfileEditor from '@/components/profile/TenantProfileEditor.vue'
import AvatarUpload from '@/components/ui/AvatarUpload.vue'
import FormAlert from '@/components/ui/FormAlert.vue'
import { useErrorMessage } from '@/composables/useErrorMessage'
import { useProfileStore } from '@/stores/profile'

const { t, d } = useI18n()
const profile = useProfileStore()
const { errorMessage } = useErrorMessage()
const error = ref<ApiErrorCode | null>(null)

const me = computed(() => profile.me)
const name = computed(() => me.value?.tenantProfile?.name ?? me.value?.agentProfile?.name ?? null)

onMounted(async () => {
  try {
    await profile.load()
  } catch (caught) {
    error.value = toApiError(caught).code
  }
})
</script>

<template>
  <div class="container page">
    <h1>{{ t('profile.title') }}</h1>

    <FormAlert v-if="error">{{ errorMessage(error) }}</FormAlert>
    <p v-else-if="!me" class="page__muted">{{ t('common.loading') }}</p>

    <template v-else>
      <section class="card summary">
        <AvatarUpload :src="me.avatarUrl" :name="name" />
        <dl class="summary__meta">
          <div>
            <dt>{{ t('fields.email') }}</dt>
            <dd>{{ me.email }}</dd>
          </div>
          <div>
            <dt>{{ t('profile.role') }}</dt>
            <dd>{{ t(`roles.${me.role}`) }}</dd>
          </div>
          <div>
            <dt>{{ t('profile.registered') }}</dt>
            <dd>{{ d(new Date(me.createdAt), 'short') }}</dd>
          </div>
        </dl>
        <RouterLink
          v-if="me.onboardingCompleted"
          class="summary__public"
          :to="{ name: 'public-profile', params: { id: me.id } }"
        >
          {{ t('profile.viewPublic') }}
        </RouterLink>
      </section>

      <section class="card">
        <TenantProfileEditor v-if="me.role === 'tenant'" :me="me" />
        <AgentProfileEditor v-else :me="me" />
      </section>
    </template>
  </div>
</template>

<style scoped>
.page {
  display: grid;
  gap: var(--space-5);
  max-width: 760px;
  padding-block: var(--space-7);
}

.page__muted {
  color: var(--color-muted);
}

.card {
  padding: var(--space-6);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.summary {
  display: grid;
  gap: var(--space-5);
}

.summary :deep(.upload) {
  padding: 0;
  border: 0;
}

.summary__meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3) var(--space-6);
  margin: 0;
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
}

.summary__meta dt {
  color: var(--color-muted);
  font-size: var(--text-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.summary__meta dd {
  margin: 0;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.summary__public {
  justify-self: start;
  font-weight: 600;
}

@media (max-width: 480px) {
  .page {
    padding-block: var(--space-5);
  }

  .card {
    padding: var(--space-5) var(--space-4);
  }
}
</style>
