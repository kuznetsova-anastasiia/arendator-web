import { describe, expect, it } from 'vitest'

import { landingFor, resolveAccess } from '@/router/access'

describe('landingFor', () => {
  it('sends users without a profile to onboarding', () => {
    expect(landingFor({ role: 'tenant', onboardingCompleted: false })).toEqual({
      name: 'onboarding',
    })
    expect(landingFor({ role: 'owner', onboardingCompleted: false })).toEqual({
      name: 'onboarding',
    })
  })

  it('sends users with a profile to their home page', () => {
    expect(landingFor({ role: 'tenant', onboardingCompleted: true })).toEqual({
      name: 'my-requests',
    })
    expect(landingFor({ role: 'realtor', onboardingCompleted: true })).toEqual({ name: 'feed' })
  })
})

describe('onboarding route', () => {
  const route = { meta: { requiresAuth: true, onboarding: true }, fullPath: '/onboarding' }

  it('is open while the profile is not filled in', () => {
    expect(
      resolveAccess(route, { isAuthenticated: true, role: 'tenant', onboardingCompleted: false }),
    ).toBe(true)
  })

  it('redirects to the home page once the profile is filled in', () => {
    expect(
      resolveAccess(route, { isAuthenticated: true, role: 'owner', onboardingCompleted: true }),
    ).toEqual({ name: 'feed' })
  })

  it('requires sign-in', () => {
    expect(resolveAccess(route, { isAuthenticated: false, role: null })).toMatchObject({
      name: 'login',
    })
  })
})
