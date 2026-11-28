export const ROLES = ['tenant', 'realtor', 'owner'] as const
export type Role = (typeof ROLES)[number]

export type Locale = 'uk' | 'en'

export interface User {
  id: string
  email: string
  role: Role
  locale: Locale
  emailVerified: boolean
  onboardingCompleted: boolean
  createdAt: string
}

export interface Session {
  accessToken: string
  expiresIn: number
  user: User
}

export const API_ERROR_CODES = [
  'VALIDATION_FAILED',
  'BAD_REQUEST',
  'NOT_FOUND',
  'CONFLICT',
  'TOO_MANY_REQUESTS',
  'SERVICE_UNAVAILABLE',
  'INTERNAL_ERROR',
  'AUTH_UNAUTHORIZED',
  'AUTH_FORBIDDEN',
  'AUTH_EMAIL_TAKEN',
  'AUTH_INVALID_CREDENTIALS',
  'AUTH_EMAIL_NOT_VERIFIED',
  'AUTH_INVALID_TOKEN',
  'NETWORK_ERROR',
  'UNKNOWN',
] as const

export type ApiErrorCode = (typeof API_ERROR_CODES)[number]

export interface FieldError {
  field: string
  rules: string[]
}
