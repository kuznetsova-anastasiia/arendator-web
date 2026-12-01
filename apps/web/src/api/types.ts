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
export const PETS = ['cat', 'dog', 'other'] as const
export const PET_CHOICES = ['none', ...PETS] as const
export const SMOKING = ['non_smoker', 'balcony', 'smoker'] as const
export const OCCUPATIONS = ['employed', 'student', 'freelance', 'other'] as const

export type LivingWith = (typeof LIVING_WITH)[number]
export type Pets = (typeof PETS)[number]
export type PetChoice = (typeof PET_CHOICES)[number]
export type Smoking = (typeof SMOKING)[number]
export type Occupation = (typeof OCCUPATIONS)[number]

export interface TenantProfile {
  name: string
  birthDate: string
  livingWith: LivingWith
  peopleCount: number
  pets: Pets[]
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
    pets: Pets[]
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

export const LISTING_STATUSES = ['active', 'paused', 'expired', 'closed'] as const
export const CURRENCIES = ['UAH', 'USD'] as const
export const ROOM_OPTIONS = ['studio', 'one', 'two', 'three', 'four_plus'] as const
export const RENT_TERMS = ['month', 'half_year', 'year'] as const
export const MOVE_IN_PERIODS = ['asap', 'within_month', 'in_1_3_months', 'flexible'] as const
export const WISHES = [
  'furniture',
  'appliances',
  'washing_machine',
  'dishwasher',
  'balcony',
  'parking',
  'near_metro',
  'pets_allowed',
] as const

export type ListingStatus = (typeof LISTING_STATUSES)[number]
export type Currency = (typeof CURRENCIES)[number]
export type RoomOption = (typeof ROOM_OPTIONS)[number]
export type RentTerm = (typeof RENT_TERMS)[number]
export type MoveInPeriod = (typeof MOVE_IN_PERIODS)[number]
export type Wish = (typeof WISHES)[number]

export interface Listing {
  id: string
  city: string
  districts: string[]
  budgetMin: number
  budgetMax: number
  currency: Currency
  rooms: RoomOption[]
  moveIn: MoveInPeriod
  rentTerm: RentTerm
  wishes: Wish[]
  description: string | null
  status: ListingStatus
  expiresAt: string
  createdAt: string
}

export interface ListingWithTenant extends Listing {
  tenant: PublicProfile | null
}

export interface ListingDetails extends ListingWithTenant {
  isOwner: boolean
}

export const FEED_SORTS = ['newest', 'budget_asc', 'budget_desc'] as const
export const PETS_FILTERS = ['with', 'without'] as const

export type FeedSort = (typeof FEED_SORTS)[number]
export type PetsFilter = (typeof PETS_FILTERS)[number]

export interface FeedPage {
  items: ListingWithTenant[]
  total: number
  page: number
  pageSize: number
  pageCount: number
}

export interface LocalizedName {
  uk: string
  en: string
}

export interface City {
  key: string
  name: LocalizedName
  districts: { key: string; name: LocalizedName }[]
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
  'LISTING_LIMIT_REACHED',
  'LISTING_NOT_EDITABLE',
  'LISTING_INVALID_STATUS',
  'NETWORK_ERROR',
  'UNKNOWN',
] as const

export type ApiErrorCode = (typeof API_ERROR_CODES)[number]

export interface FieldError {
  field: string
  rules: string[]
}
