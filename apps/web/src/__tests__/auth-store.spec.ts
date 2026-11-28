import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { authApi } from '@/api/auth'
import { ApiError } from '@/api/errors'
import { getAccessToken } from '@/api/http'
import type { Session } from '@/api/types'
import { useAuthStore } from '@/stores/auth'

vi.mock('@/api/auth', () => ({
  authApi: {
    register: vi.fn<(payload: unknown) => Promise<void>>(),
    login: vi.fn<(payload: unknown) => Promise<unknown>>(),
    refresh: vi.fn<() => Promise<unknown>>(),
    logout: vi.fn<() => Promise<void>>(),
    verifyEmail: vi.fn<(token: string) => Promise<unknown>>(),
    resendVerification: vi.fn<(email: string) => Promise<void>>(),
  },
}))

const api = vi.mocked(authApi)

const session: Session = {
  accessToken: 'access-1',
  expiresIn: 900,
  user: {
    id: 'u1',
    email: 'anna@example.com',
    role: 'tenant',
    locale: 'uk',
    emailVerified: true,
    onboardingCompleted: false,
    avatarUrl: null,
    createdAt: '2026-11-28T00:00:00.000Z',
  },
}

const unauthorized = new ApiError(401, 'AUTH_INVALID_TOKEN', 'invalid')

describe('auth store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    sessionStorage.clear()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.clearAllMocks()
  })

  it('does not call refresh on start when there was no session', async () => {
    const auth = useAuthStore()

    await auth.init()

    expect(api.refresh).not.toHaveBeenCalled()
    expect(auth.initialized).toBe(true)
    expect(auth.isAuthenticated).toBe(false)
  })

  it('restores the session on start', async () => {
    localStorage.setItem('arendator.hasSession', '1')
    api.refresh.mockResolvedValue(session)
    const auth = useAuthStore()

    await auth.init()

    expect(auth.user?.email).toBe('anna@example.com')
    expect(getAccessToken()).toBe('access-1')
  })

  it('retries the restore once to survive a refresh race between tabs', async () => {
    localStorage.setItem('arendator.hasSession', '1')
    api.refresh.mockRejectedValueOnce(unauthorized).mockResolvedValueOnce(session)
    const auth = useAuthStore()

    const init = auth.init()
    await vi.runAllTimersAsync()
    await init

    expect(api.refresh).toHaveBeenCalledTimes(2)
    expect(auth.isAuthenticated).toBe(true)
  })

  it('stays signed out when both restore attempts fail', async () => {
    localStorage.setItem('arendator.hasSession', '1')
    api.refresh.mockRejectedValue(unauthorized)
    const auth = useAuthStore()

    const init = auth.init()
    await vi.runAllTimersAsync()
    await init

    expect(auth.isAuthenticated).toBe(false)
    expect(localStorage.getItem('arendator.hasSession')).toBeNull()
  })

  it('remembers the normalized email after registration', async () => {
    api.register.mockResolvedValue()
    const auth = useAuthStore()

    await auth.register({
      email: ' Anna@Example.com ',
      password: 'supersecret1',
      role: 'tenant',
      locale: 'uk',
    })

    expect(auth.pendingEmail).toBe('anna@example.com')
    expect(sessionStorage.getItem('arendator.pendingEmail')).toBe('anna@example.com')
  })

  it('applies the session on login and keeps no token in storage', async () => {
    api.login.mockResolvedValue(session)
    const auth = useAuthStore()

    const user = await auth.login({ email: 'anna@example.com', password: 'supersecret1' })

    expect(user.role).toBe('tenant')
    expect(getAccessToken()).toBe('access-1')
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain('access-1')
  })

  it('clears the session on logout even if the request fails', async () => {
    api.login.mockResolvedValue(session)
    api.logout.mockRejectedValue(new ApiError(0, 'NETWORK_ERROR', 'offline'))
    const auth = useAuthStore()
    await auth.login({ email: 'anna@example.com', password: 'supersecret1' })

    await expect(auth.logout()).rejects.toBeInstanceOf(ApiError)

    expect(auth.isAuthenticated).toBe(false)
    expect(getAccessToken()).toBeNull()
  })
})
