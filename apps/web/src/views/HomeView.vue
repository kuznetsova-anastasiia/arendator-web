<script setup lang="ts">
import { onMounted, ref } from 'vue'

type ApiStatus = 'loading' | 'ok' | 'error'

const apiStatus = ref<ApiStatus>('loading')

onMounted(async () => {
  try {
    const response = await fetch('/api/health')
    apiStatus.value = response.ok ? 'ok' : 'error'
  } catch {
    apiStatus.value = 'error'
  }
})
</script>

<template>
  <main class="home">
    <h1>Arendator</h1>
    <p>Describe the apartment you are looking for and let offers come to you.</p>
    <p class="status" :data-status="apiStatus">API: {{ apiStatus }}</p>
  </main>
</template>

<style scoped>
.home {
  max-width: 640px;
  margin: 80px auto;
  padding: 0 16px;
  font-family: system-ui, sans-serif;
}

.status[data-status='ok'] {
  color: #15803d;
}

.status[data-status='error'] {
  color: #b91c1c;
}
</style>
