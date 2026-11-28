<script setup lang="ts">
withDefaults(defineProps<{ variant?: 'error' | 'success' | 'info' }>(), {
  variant: 'error',
})
</script>

<template>
  <div class="alert" :class="`alert--${variant}`" :role="variant === 'error' ? 'alert' : 'status'">
    <slot />
  </div>
</template>

<style scoped>
.alert {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  border-left: 4px solid currentColor;
  font-size: var(--text-sm);
}

.alert--error {
  background: var(--color-danger-soft);
  color: var(--color-danger);
}

.alert--success {
  background: var(--color-success-soft);
  color: var(--color-success);
}

.alert--info {
  background: var(--color-info-soft);
  color: var(--color-info);
}

.alert :deep(p) {
  color: var(--color-text);
}
</style>
