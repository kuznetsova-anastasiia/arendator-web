import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'

import { toApiError } from './errors'

interface RetriableConfig extends InternalAxiosRequestConfig {
  retried?: boolean
}

interface AuthHandlers {
  refresh: () => Promise<string | null>
  onSessionExpired: () => void
}

export const http = axios.create({
  baseURL: '/api',
  withCredentials: true,
  timeout: 15_000,
})

let accessToken: string | null = null
let handlers: AuthHandlers | null = null
let refreshPromise: Promise<string | null> | null = null

export function setAccessToken(token: string | null): void {
  accessToken = token
}

export function getAccessToken(): string | null {
  return accessToken
}

export function configureAuthHandlers(next: AuthHandlers | null): void {
  handlers = next
}

function isAuthEndpoint(url: string | undefined): boolean {
  return url?.startsWith('/auth/') ?? false
}

export function refreshAccessToken(): Promise<string | null> {
  if (!handlers) {
    return Promise.resolve(null)
  }

  refreshPromise ??= handlers.refresh().finally(() => {
    refreshPromise = null
  })

  return refreshPromise
}

http.interceptors.request.use((config) => {
  if (accessToken && !isAuthEndpoint(config.url)) {
    config.headers.set('Authorization', `Bearer ${accessToken}`)
  }

  return config
})

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined

    if (error.response?.status !== 401 || !config || config.retried || isAuthEndpoint(config.url)) {
      throw toApiError(error)
    }

    config.retried = true
    const token = await refreshAccessToken()

    if (!token) {
      handlers?.onSessionExpired()
      throw toApiError(error)
    }

    config.headers.set('Authorization', `Bearer ${token}`)
    return http(config)
  },
)
