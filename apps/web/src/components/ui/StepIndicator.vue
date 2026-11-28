<script setup lang="ts">
import { useI18n } from 'vue-i18n'

defineProps<{ steps: string[]; current: number }>()

const { t } = useI18n()
</script>

<template>
  <nav :aria-label="t('onboarding.progress')">
    <ol class="steps">
      <li
        v-for="(step, index) in steps"
        :key="step"
        class="step"
        :class="{ 'step--done': index < current, 'step--current': index === current }"
        :aria-current="index === current ? 'step' : undefined"
      >
        <span class="step__marker" aria-hidden="true">
          <svg v-if="index < current" viewBox="0 0 16 16" width="14" height="14">
            <path d="m3 8 3.5 3.5L13 5" fill="none" stroke="currentColor" stroke-width="2.2" />
          </svg>
          <template v-else>{{ index + 1 }}</template>
        </span>
        <span class="step__label">{{ step }}</span>
      </li>
    </ol>
  </nav>
</template>

<style scoped>
.steps {
  display: flex;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.step {
  display: flex;
  flex: 1;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  padding-bottom: var(--space-2);
  border-bottom: 3px solid var(--color-border);
  color: var(--color-muted);
  font-size: var(--text-sm);
  font-weight: 600;
}

.step--done,
.step--current {
  border-color: var(--color-primary);
  color: var(--color-text);
}

.step__marker {
  display: grid;
  flex: none;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--color-sunken);
  font-size: var(--text-xs);
  font-weight: 800;
}

.step--current .step__marker,
.step--done .step__marker {
  background: var(--color-primary);
  color: var(--color-on-primary);
}

.step__label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 560px) {
  .step:not(.step--current) .step__label {
    display: none;
  }
}
</style>
