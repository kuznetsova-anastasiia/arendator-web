import { useI18n } from 'vue-i18n'

import type { ApiErrorCode } from '@/api/types'

export function useErrorMessage() {
  const { t, te } = useI18n()

  function errorMessage(code: ApiErrorCode | null | undefined): string {
    if (!code) {
      return ''
    }

    const key = `errors.${code}`
    return te(key) ? t(key) : t('errors.UNKNOWN')
  }

  function fieldMessage(key: string | undefined): string | undefined {
    if (!key) {
      return undefined
    }

    return te(key) ? t(key) : t('validation.invalid')
  }

  return { errorMessage, fieldMessage }
}
