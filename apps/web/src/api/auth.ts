import { http } from './http'
import type { Locale, Role, Session, User } from './types'

export interface RegisterPayload {
  email: string
  password: string
  role: Role
  locale: Locale
}

export interface LoginPayload {
  email: string
  password: string
}

export const authApi = {
  async register(payload: RegisterPayload): Promise<void> {
    await http.post('/auth/register', payload)
  },

  async login(payload: LoginPayload): Promise<Session> {
    const { data } = await http.post<Session>('/auth/login', payload)
    return data
  },

  async refresh(): Promise<Session> {
    const { data } = await http.post<Session>('/auth/refresh')
    return data
  },

  async logout(): Promise<void> {
    await http.post('/auth/logout')
  },

  async verifyEmail(token: string): Promise<Session> {
    const { data } = await http.post<Session>('/auth/verify-email', { token })
    return data
  },

  async resendVerification(email: string): Promise<void> {
    await http.post('/auth/resend-verification', { email })
  },

  async forgotPassword(email: string): Promise<void> {
    await http.post('/auth/forgot-password', { email })
  },

  async resetPassword(token: string, password: string): Promise<void> {
    await http.post('/auth/reset-password', { token, password })
  },

  async me(): Promise<User> {
    const { data } = await http.get<User>('/me')
    return data
  },
}
