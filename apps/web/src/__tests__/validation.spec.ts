import { describe, expect, it } from 'vitest'

import { loginSchema, registerSchema, resetPasswordSchema } from '@/validation/auth'
import { zodSchema } from '@/validation/zod-schema'

async function errorsOf(schema: Parameters<typeof zodSchema>[0], values: unknown) {
  const result = await zodSchema(schema).parse(values as never)
  return Object.fromEntries(result.errors.map((error) => [error.path, error.errors[0]]))
}

describe('auth validation', () => {
  it('returns translation keys for empty fields', async () => {
    expect(await errorsOf(registerSchema, {})).toEqual({
      role: 'validation.roleRequired',
      email: 'validation.required',
      password: 'validation.required',
      passwordConfirm: 'validation.required',
    })
  })

  it('checks the email format and password length', async () => {
    const errors = await errorsOf(loginSchema, { email: 'anna', password: '' })

    expect(errors.email).toBe('validation.email')
    expect(errors.password).toBe('validation.required')

    const short = await errorsOf(resetPasswordSchema, { password: '123', passwordConfirm: '123' })
    expect(short.password).toBe('validation.passwordMin')
  })

  it('requires matching passwords', async () => {
    const errors = await errorsOf(resetPasswordSchema, {
      password: 'supersecret1',
      passwordConfirm: 'supersecret2',
    })

    expect(errors).toEqual({ passwordConfirm: 'validation.passwordMismatch' })
  })

  it('trims the email and returns parsed values', async () => {
    const result = await zodSchema(registerSchema).parse({
      role: 'owner',
      email: '  anna@example.com ',
      password: 'supersecret1',
      passwordConfirm: 'supersecret1',
    })

    expect(result.errors).toEqual([])
    expect(result.value?.email).toBe('anna@example.com')
  })
})
