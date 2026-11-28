<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

import BaseButton from '@/components/ui/BaseButton.vue'
import UserAvatar from '@/components/ui/UserAvatar.vue'
import { useErrorMessage } from '@/composables/useErrorMessage'
import { useFileUpload } from '@/composables/useFileUpload'
import { useProfileStore } from '@/stores/profile'

defineProps<{ src: string | null; name?: string | null }>()

const { t } = useI18n()
const { errorMessage } = useErrorMessage()
const profile = useProfileStore()
const { upload, uploading, progress, error, accept } = useFileUpload()

const input = ref<HTMLInputElement | null>(null)
const dragging = ref(false)
const removing = ref(false)

async function send(file: File | undefined): Promise<void> {
  if (!file) return
  await upload(file, (selected, onProgress) => profile.uploadAvatar(selected, onProgress))
  if (input.value) input.value.value = ''
}

function onDrop(event: DragEvent): void {
  dragging.value = false
  void send(event.dataTransfer?.files[0])
}

async function remove(): Promise<void> {
  removing.value = true
  error.value = null

  try {
    await profile.removeAvatar()
  } finally {
    removing.value = false
  }
}
</script>

<template>
  <div
    class="upload"
    :class="{ 'upload--dragging': dragging }"
    @dragover.prevent="dragging = true"
    @dragleave.prevent="dragging = false"
    @drop.prevent="onDrop"
  >
    <div class="upload__preview">
      <UserAvatar :src="src" :name="name" :size="88" />
      <span v-if="uploading" class="upload__progress" aria-live="polite">{{ progress }}%</span>
    </div>

    <div class="upload__body">
      <p class="upload__title">{{ t('profile.avatar.title') }}</p>
      <p class="upload__hint">{{ t('profile.avatar.hint') }}</p>
      <div class="upload__actions">
        <BaseButton variant="secondary" :loading="uploading" @click="input?.click()">
          {{ src ? t('profile.avatar.change') : t('profile.avatar.upload') }}
        </BaseButton>
        <BaseButton v-if="src" variant="ghost" :loading="removing" @click="remove">
          {{ t('profile.avatar.remove') }}
        </BaseButton>
      </div>
      <p v-if="error" class="upload__error" role="alert">{{ errorMessage(error) }}</p>
    </div>

    <input
      ref="input"
      class="visually-hidden"
      type="file"
      :accept="accept.join(',')"
      :aria-label="t('profile.avatar.upload')"
      tabindex="-1"
      @change="send(($event.target as HTMLInputElement).files?.[0])"
    />
  </div>
</template>

<style scoped>
.upload {
  display: flex;
  align-items: center;
  gap: var(--space-5);
  padding: var(--space-4);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  transition:
    border-color 0.15s ease,
    background-color 0.15s ease;
}

.upload--dragging {
  border-color: var(--color-primary);
  background: var(--color-primary-soft);
}

.upload__preview {
  position: relative;
}

.upload__progress {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: rgb(21 33 28 / 55%);
  color: var(--color-on-primary);
  font-weight: 800;
}

.upload__body {
  display: grid;
  gap: var(--space-2);
  min-width: 0;
}

.upload__title {
  font-weight: 700;
}

.upload__hint {
  color: var(--color-muted);
  font-size: var(--text-sm);
}

.upload__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.upload__error {
  color: var(--color-danger);
  font-size: var(--text-sm);
}

@media (max-width: 480px) {
  .upload {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
