<script setup lang="ts">
withDefaults(defineProps<{ title: string; subtitle?: string; wide?: boolean }>(), {
  subtitle: undefined,
  wide: false,
})
</script>

<template>
  <section class="auth" :class="{ 'auth--wide': wide }">
    <header class="auth__header">
      <h1 class="auth__title">{{ title }}</h1>
      <p v-if="subtitle" class="auth__subtitle">{{ subtitle }}</p>
    </header>
    <slot />
    <footer v-if="$slots.footer" class="auth__footer">
      <slot name="footer" />
    </footer>
  </section>
</template>

<style scoped>
.auth {
  display: grid;
  gap: var(--space-5);
  width: 100%;
  max-width: 440px;
  margin: var(--space-7) auto;
  padding: var(--space-6);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.auth--wide {
  max-width: 620px;
}

.auth__header {
  display: grid;
  gap: var(--space-2);
}

.auth__title {
  font-size: var(--text-xl);
}

.auth__subtitle {
  color: var(--color-muted);
}

.auth__footer {
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
  color: var(--color-muted);
  font-size: var(--text-sm);
  text-align: center;
}

@media (max-width: 480px) {
  .auth {
    margin: var(--space-4) auto;
    padding: var(--space-5) var(--space-4);
  }
}
</style>
