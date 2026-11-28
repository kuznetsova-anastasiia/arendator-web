import { describe, expect, it } from 'vitest'
import type { RouteMeta } from 'vue-router'

import { homeFor, resolveAccess, safeRedirect } from '@/router/access'

function route(meta: RouteMeta, fullPath = '/target') {
  return { meta, fullPath }
}

const guest = { isAuthenticated: false, role: null }
const tenant = { isAuthenticated: true, role: 'tenant' as const }
const realtor = { isAuthenticated: true, role: 'realtor' as const }

describe('homeFor', () => {
  it('sends tenants to their requests and agents to the feed', () => {
    expect(homeFor('tenant')).toEqual({ name: 'my-requests' })
    expect(homeFor('realtor')).toEqual({ name: 'feed' })
    expect(homeFor('owner')).toEqual({ name: 'feed' })
  })
})

describe('resolveAccess', () => {
  it('lets everyone open public pages', () => {
    expect(resolveAccess(route({}), guest)).toBe(true)
    expect(resolveAccess(route({}), tenant)).toBe(true)
  })

  it('redirects guests from protected pages to login with a return path', () => {
    expect(resolveAccess(route({ roles: ['tenant'] }, '/my-requests'), guest)).toEqual({
      name: 'login',
      query: { redirect: '/my-requests' },
    })
    expect(resolveAccess(route({ requiresAuth: true }), guest)).toMatchObject({ name: 'login' })
  })

  it('redirects signed-in users away from guest-only pages', () => {
    expect(resolveAccess(route({ guestOnly: true }), tenant)).toEqual({ name: 'my-requests' })
    expect(resolveAccess(route({ guestOnly: true }), realtor)).toEqual({ name: 'feed' })
  })

  it('redirects users without the required role to their home page', () => {
    expect(resolveAccess(route({ roles: ['realtor', 'owner'] }), tenant)).toEqual({
      name: 'my-requests',
    })
    expect(resolveAccess(route({ roles: ['tenant'] }), realtor)).toEqual({ name: 'feed' })
  })

  it('lets users with the required role in', () => {
    expect(resolveAccess(route({ roles: ['realtor', 'owner'] }), realtor)).toBe(true)
  })
})

describe('safeRedirect', () => {
  it('accepts internal paths', () => {
    expect(safeRedirect('/my-requests')).toBe('/my-requests')
    expect(safeRedirect('/feed?city=kyiv')).toBe('/feed?city=kyiv')
  })

  it('rejects external and malformed targets', () => {
    expect(safeRedirect('https://evil.example')).toBeNull()
    expect(safeRedirect('//evil.example')).toBeNull()
    expect(safeRedirect('/\\evil.example')).toBeNull()
    expect(safeRedirect('feed')).toBeNull()
    expect(safeRedirect(['/feed'])).toBeNull()
    expect(safeRedirect(undefined)).toBeNull()
  })
})
