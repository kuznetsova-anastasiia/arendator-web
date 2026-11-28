<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import { type AppLocale, setLocale, SUPPORTED_LOCALES } from '@/i18n'

const { t, locale } = useI18n()

const short: Record<AppLocale, string> = { uk: 'УКР', en: 'ENG' }
</script>

<template>
  <div class="lang" role="group" :aria-label="t('language.label')">
    <button
      v-for="code in SUPPORTED_LOCALES"
      :key="code"
      type="button"
      class="lang__option"
      :class="{ 'lang__option--active': locale === code }"
      :aria-pressed="locale === code"
      :lang="code"
      :title="t(`language.${code}`)"
      @click="setLocale(code)"
    >
      {{ short[code] }}
    </button>
  </div>
</template>

<style scoped>
.lang {
  display: inline-flex;
  padding: 3px;
  border-radius: var(--radius-md);
  background: var(--color-sunken);
}

.lang__option {
  min-width: 44px;
  min-height: 32px;
  padding: 0 var(--space-2);
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-muted);
  font: inherit;
  font-size: var(--text-xs);
  font-weight: 700;
  letter-spacing: 0.04em;
  cursor: pointer;
}

.lang__option--active {
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: 0 1px 2px rgb(21 33 28 / 12%);
}
</style>
