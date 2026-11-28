import { defineStore } from 'pinia'
import { ref } from 'vue'

import { type ProfilePayload, profileApi } from '@/api/profile'
import type { Me } from '@/api/types'
import { useAuthStore } from './auth'

export const useProfileStore = defineStore('profile', () => {
  const me = ref<Me | null>(null)
  const loading = ref(false)

  function apply(next: Me): Me {
    me.value = next
    useAuthStore().updateUser({
      onboardingCompleted: next.onboardingCompleted,
      avatarUrl: next.avatarUrl,
    })
    return next
  }

  async function load(): Promise<Me> {
    loading.value = true

    try {
      return apply(await profileApi.me())
    } finally {
      loading.value = false
    }
  }

  async function save(payload: ProfilePayload): Promise<Me> {
    return apply(await profileApi.save(payload))
  }

  async function uploadAvatar(file: File, onProgress?: (percent: number) => void): Promise<Me> {
    return apply(await profileApi.uploadAvatar(file, onProgress))
  }

  async function removeAvatar(): Promise<Me> {
    return apply(await profileApi.removeAvatar())
  }

  function reset(): void {
    me.value = null
  }

  return { me, loading, load, save, uploadAvatar, removeAvatar, reset }
})
