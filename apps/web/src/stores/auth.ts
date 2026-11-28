import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { authApi, type LoginPayload, type RegisterPayload } from '@/api/auth'
import { setAccessToken } from '@/api/http'
import type { Session, User } from '@/api/types'

const PENDING_EMAIL_KEY = 'arendator.pendingEmail'
const SESSION_HINT_KEY = 'arendator.hasSession'
const RESTORE_RETRY_DELAY_MS = 400

function hasSessionHint(): boolean {
  try {
    return localStorage.getItem(SESSION_HINT_KEY) === '1'
  } catch {
    return false
  }
}

function writeSessionHint(active: boolean): void {
  try {
    if (active) {
      localStorage.setItem(SESSION_HINT_KEY, '1')
    } else {
      localStorage.removeItem(SESSION_HINT_KEY)
    }
  } catch {
    return
  }
}

function readPendingEmail(): string | null {
  try {
    return sessionStorage.getItem(PENDING_EMAIL_KEY)
  } catch {
    return null
  }
}

function writePendingEmail(email: string | null): void {
  try {
    if (email) {
      sessionStorage.setItem(PENDING_EMAIL_KEY, email)
    } else {
      sessionStorage.removeItem(PENDING_EMAIL_KEY)
    }
  } catch {
    return
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const pendingEmail = ref<string | null>(readPendingEmail())
  const initialized = ref(false)
  let initPromise: Promise<void> | null = null

  const isAuthenticated = computed(() => user.value !== null)
  const role = computed(() => user.value?.role ?? null)

  function applySession(session: Session): void {
    setAccessToken(session.accessToken)
    user.value = session.user
    writeSessionHint(true)
  }

  function clearSession(): void {
    setAccessToken(null)
    user.value = null
    writeSessionHint(false)
  }

  function updateUser(patch: Partial<User>): void {
    if (user.value) {
      user.value = { ...user.value, ...patch }
    }
  }

  function setPendingEmail(email: string | null): void {
    pendingEmail.value = email
    writePendingEmail(email)
  }

  async function refreshSession(): Promise<string | null> {
    try {
      const session = await authApi.refresh()
      applySession(session)
      return session.accessToken
    } catch {
      clearSession()
      return null
    }
  }

  function init(): Promise<void> {
    initPromise ??= (async () => {
      if (hasSessionHint()) {
        const token = await refreshSession()

        if (!token) {
          await delay(RESTORE_RETRY_DELAY_MS)
          await refreshSession()
        }
      }

      initialized.value = true
    })()

    return initPromise
  }

  async function register(payload: RegisterPayload): Promise<void> {
    await authApi.register(payload)
    setPendingEmail(payload.email.trim().toLowerCase())
  }

  async function login(payload: LoginPayload): Promise<User> {
    const session = await authApi.login(payload)
    applySession(session)
    setPendingEmail(null)
    return session.user
  }

  async function verifyEmail(token: string): Promise<User> {
    const session = await authApi.verifyEmail(token)
    applySession(session)
    setPendingEmail(null)
    return session.user
  }

  async function resendVerification(email: string): Promise<void> {
    await authApi.resendVerification(email)
  }

  async function logout(): Promise<void> {
    try {
      await authApi.logout()
    } finally {
      clearSession()
    }
  }

  return {
    user,
    pendingEmail,
    initialized,
    isAuthenticated,
    role,
    init,
    refreshSession,
    clearSession,
    updateUser,
    register,
    login,
    verifyEmail,
    resendVerification,
    logout,
  }
})
