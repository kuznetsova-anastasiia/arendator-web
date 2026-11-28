<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import BaseButton from '@/components/ui/BaseButton.vue'
import { homeFor } from '@/router/access'
import { useAuthStore } from '@/stores/auth'

const { t } = useI18n()
const auth = useAuthStore()

const steps = ['describe', 'receive', 'choose'] as const
</script>

<template>
  <div class="container home">
    <section class="hero">
      <h1 class="hero__title">{{ t('home.title') }}</h1>
      <p class="hero__lead">{{ t('home.lead') }}</p>
      <div class="hero__actions">
        <BaseButton v-if="auth.user" :to="homeFor(auth.user.role)">
          {{ t('home.cabinetCta') }}
        </BaseButton>
        <template v-else>
          <BaseButton :to="{ name: 'register', query: { role: 'tenant' } }">
            {{ t('home.tenantCta') }}
          </BaseButton>
          <BaseButton variant="secondary" :to="{ name: 'register', query: { role: 'realtor' } }">
            {{ t('home.agentCta') }}
          </BaseButton>
        </template>
      </div>
    </section>

    <ol class="steps">
      <li v-for="(step, index) in steps" :key="step" class="step">
        <span class="step__number" aria-hidden="true">{{ index + 1 }}</span>
        <h2 class="step__title">{{ t(`home.steps.${step}.title`) }}</h2>
        <p class="step__text">{{ t(`home.steps.${step}.text`) }}</p>
      </li>
    </ol>
  </div>
</template>

<style scoped>
.home {
  display: grid;
  gap: var(--space-8);
  padding-block: var(--space-8);
}

.hero {
  display: grid;
  gap: var(--space-5);
  max-width: 760px;
}

.hero__title {
  font-size: var(--text-2xl);
  font-weight: 800;
  letter-spacing: -0.02em;
}

.hero__lead {
  max-width: 60ch;
  color: var(--color-muted);
  font-size: var(--text-lg);
}

.hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}

.step {
  display: grid;
  align-content: start;
  gap: var(--space-2);
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
}

.step__number {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  margin-bottom: var(--space-2);
  border-radius: 50%;
  background: var(--color-primary-soft);
  color: var(--color-primary);
  font-weight: 800;
}

.step__title {
  font-size: var(--text-lg);
}

.step__text {
  color: var(--color-muted);
}

@media (max-width: 760px) {
  .home {
    gap: var(--space-6);
    padding-block: var(--space-6);
  }

  .steps {
    grid-template-columns: 1fr;
  }
}
</style>
