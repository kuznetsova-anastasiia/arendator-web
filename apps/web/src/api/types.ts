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
  avatarUrl: string | null
  createdAt: string
}

export const LIVING_WITH = ['alone', 'partner', 'children', 'friends'] as const
export const PETS = ['none', 'cat', 'dog', 'other'] as const
export const SMOKING = ['non_smoker', 'balcony', 'smoker'] as const
export const OCCUPATIONS = ['employed', 'student', 'freelance', 'other'] as const

export type LivingWith = (typeof LIVING_WITH)[number]
export type Pets = (typeof PETS)[number]
export type Smoking = (typeof SMOKING)[number]
export type Occupation = (typeof OCCUPATIONS)[number]

export interface TenantProfile {
  name: string
  birthDate: string
  livingWith: LivingWith
  peopleCount: number
  pets: Pets
  petsComment: string | null
  smoking: Smoking
  occupation: Occupation | null
  about: string | null
}

export interface AgentProfile {
  name: string
  phone: string
  agency: string | null
  experienceYears: number | null
  about: string | null
}

export interface Me extends User {
  tenantProfile: TenantProfile | null
  agentProfile: AgentProfile | null
}

export interface PublicProfile {
  id: string
  role: Role
  name: string
  avatarUrl: string | null
  memberSince: string
  tenant: {
    ageRange: string | null
    livingWith: LivingWith
    peopleCount: number
    pets: Pets
    petsComment: string | null
    smoking: Smoking
    occupation: Occupation | null
    about: string | null
  } | null
  agent: {
    agency: string | null
    experienceYears: number | null
    about: string | null
  } | null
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
  'FILE_INVALID_IMAGE',
  'FILE_TOO_LARGE',
  'PROFILE_REQUIRED',
  'NETWORK_ERROR',
  'UNKNOWN',
] as const

export type ApiErrorCode = (typeof API_ERROR_CODES)[number]

export interface FieldError {
  field: string
  rules: string[]
}
