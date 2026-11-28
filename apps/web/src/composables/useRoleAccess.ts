import { computed } from 'vue'

import type { Role } from '@/api/types'
import { useAuthStore } from '@/stores/auth'

export function useRoleAccess() {
  const auth = useAuthStore()

  const role = computed(() => auth.user?.role ?? null)
  const isTenant = computed(() => role.value === 'tenant')
  const isAgent = computed(() => role.value === 'realtor' || role.value === 'owner')

  function hasRole(...roles: Role[]): boolean {
    return role.value !== null && roles.includes(role.value)
  }

  return { role, isTenant, isAgent, hasRole }
}
