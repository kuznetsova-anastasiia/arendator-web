import type { RouteLocationNormalized, RouteLocationRaw } from 'vue-router'

import type { Role, User } from '@/api/types'

import './meta'

export interface AccessState {
  isAuthenticated: boolean
  role: Role | null
  onboardingCompleted?: boolean
}

export function homeFor(role: Role): RouteLocationRaw {
  return role === 'tenant' ? { name: 'my-requests' } : { name: 'feed' }
}

export function landingFor(user: Pick<User, 'role' | 'onboardingCompleted'>): RouteLocationRaw {
  return user.onboardingCompleted ? homeFor(user.role) : { name: 'onboarding' }
}

export function safeRedirect(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }

  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return null
  }

  return value
}

export function resolveAccess(
  to: Pick<RouteLocationNormalized, 'meta' | 'fullPath'>,
  state: AccessState,
): true | RouteLocationRaw {
  const { meta } = to

  if (meta.guestOnly && state.isAuthenticated && state.role) {
    return homeFor(state.role)
  }

  if ((meta.requiresAuth || meta.roles) && !state.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  if (meta.roles && state.role && !meta.roles.includes(state.role)) {
    return homeFor(state.role)
  }

  if (meta.onboarding && state.onboardingCompleted && state.role) {
    return homeFor(state.role)
  }

  return true
}
