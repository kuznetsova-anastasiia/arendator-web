import { isAxiosError } from 'axios'

import { API_ERROR_CODES, type ApiErrorCode, type FieldError } from './types'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode,
    message: string,
    readonly fieldErrors: FieldError[] = [],
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

function isApiErrorCode(value: unknown): value is ApiErrorCode {
  return typeof value === 'string' && (API_ERROR_CODES as readonly string[]).includes(value)
}

function isFieldErrorList(value: unknown): value is FieldError[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as FieldError).field === 'string' &&
        Array.isArray((item as FieldError).rules),
    )
  )
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error
  }

  if (!isAxiosError(error)) {
    return new ApiError(0, 'UNKNOWN', error instanceof Error ? error.message : 'Unknown error')
  }

  if (!error.response) {
    return new ApiError(0, 'NETWORK_ERROR', error.message)
  }

  const { status, data } = error.response
  const body = typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : {}
  const code = isApiErrorCode(body.code) ? body.code : 'UNKNOWN'
  const message = typeof body.message === 'string' ? body.message : error.message
  const fieldErrors = isFieldErrorList(body.details) ? body.details : []

  return new ApiError(status, code, message, fieldErrors)
}
