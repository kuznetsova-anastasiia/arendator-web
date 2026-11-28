import 'vue-router'

import type { Role } from '@/api/types'

declare module 'vue-router' {
  interface RouteMeta {
    titleKey?: string
    requiresAuth?: boolean
    guestOnly?: boolean
    roles?: Role[]
    onboarding?: boolean
  }
}
