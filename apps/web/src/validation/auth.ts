import { z } from 'zod'

import { ROLES } from '@/api/types'

export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128

const requiredString = () => z.string({ message: 'validation.required' })

const email = requiredString()
  .trim()
  .min(1, { message: 'validation.required' })
  .pipe(z.email({ message: 'validation.email' }))

const password = requiredString()
  .min(1, { message: 'validation.required' })
  .min(PASSWORD_MIN_LENGTH, { message: 'validation.passwordMin' })
  .max(PASSWORD_MAX_LENGTH, { message: 'validation.passwordMax' })

const newPasswordPair = z
  .object({
    password,
    passwordConfirm: requiredString().min(1, { message: 'validation.required' }),
  })
  .refine((values) => values.password === values.passwordConfirm, {
    message: 'validation.passwordMismatch',
    path: ['passwordConfirm'],
  })

export const registerSchema = z
  .object({
    role: z.enum(ROLES, { message: 'validation.roleRequired' }),
    email,
    password,
    passwordConfirm: requiredString().min(1, { message: 'validation.required' }),
  })
  .refine((values) => values.password === values.passwordConfirm, {
    message: 'validation.passwordMismatch',
    path: ['passwordConfirm'],
  })

export const loginSchema = z.object({
  email,
  password: requiredString().min(1, { message: 'validation.required' }),
})

export const emailSchema = z.object({ email })

export const resetPasswordSchema = newPasswordPair

export type RegisterValues = z.input<typeof registerSchema>
export type LoginValues = z.input<typeof loginSchema>
export type EmailValues = z.input<typeof emailSchema>
export type ResetPasswordValues = z.input<typeof resetPasswordSchema>
