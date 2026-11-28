import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { authApi } from '@/api/auth'
import { ApiError } from '@/api/errors'
import { i18n, setLocale } from '@/i18n'
import LoginView from '@/views/auth/LoginView.vue'

vi.mock('@/api/auth', () => ({
  authApi: {
    login: vi.fn<(payload: unknown) => Promise<unknown>>(),
    resendVerification: vi.fn<(email: string) => Promise<void>>(),
  },
}))

const api = vi.mocked(authApi)
const Empty = { template: '<div />' }

function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/login', name: 'login', component: LoginView },
      { path: '/register', name: 'register', component: Empty },
      { path: '/forgot-password', name: 'forgot-password', component: Empty },
      { path: '/my-requests', name: 'my-requests', component: Empty },
      { path: '/feed', name: 'feed', component: Empty },
      { path: '/onboarding', name: 'onboarding', component: Empty },
    ],
  })
}

async function renderLogin(path = '/login') {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createTestRouter()
  await router.push(path)
  await router.isReady()

  const wrapper = mount(LoginView, { global: { plugins: [pinia, router, i18n] } })
  return { wrapper, router }
}

async function fillAndSubmit(wrapper: Awaited<ReturnType<typeof renderLogin>>['wrapper']) {
  await wrapper.find('input[type="email"]').setValue('anna@example.com')
  await wrapper.find('input[type="password"]').setValue('supersecret1')
  await wrapper.find('form').trigger('submit')
  await vi.waitFor(() => expect(api.login).toHaveBeenCalled())
  await flushPromises()
}

describe('LoginView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setLocale('en')
  })

  it('offers to resend the email when it is not verified', async () => {
    api.login.mockRejectedValue(new ApiError(403, 'AUTH_EMAIL_NOT_VERIFIED', 'not verified'))
    api.resendVerification.mockResolvedValue()
    const { wrapper } = await renderLogin()

    await fillAndSubmit(wrapper)
    expect(wrapper.text()).toContain('Please confirm your email first')

    const resend = wrapper
      .findAll('button')
      .find((button) => button.text() === 'Send the email again')
    await resend?.trigger('click')

    await vi.waitFor(() => expect(wrapper.text()).toContain('Email sent. Check your inbox.'))
    expect(api.resendVerification).toHaveBeenCalledWith('anna@example.com')
  })

  it('shows a translated error for wrong credentials', async () => {
    api.login.mockRejectedValue(new ApiError(401, 'AUTH_INVALID_CREDENTIALS', 'invalid'))
    const { wrapper } = await renderLogin()

    await fillAndSubmit(wrapper)

    expect(wrapper.text()).toContain('Wrong email or password')
  })

  it('opens the safe redirect target after login', async () => {
    api.login.mockResolvedValue({
      accessToken: 'token',
      expiresIn: 900,
      user: {
        id: 'u1',
        email: 'anna@example.com',
        role: 'realtor',
        locale: 'en',
        emailVerified: true,
        onboardingCompleted: true,
        avatarUrl: null,
        createdAt: '2026-11-28T00:00:00.000Z',
      },
    })
    const { wrapper, router } = await renderLogin('/login?redirect=//evil.example')

    await fillAndSubmit(wrapper)

    await vi.waitFor(() => expect(router.currentRoute.value.name).toBe('feed'))
  })
})
