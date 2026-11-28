import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/api/errors'
import { configureAuthHandlers, http, setAccessToken } from '@/api/http'

const originalAdapter = http.defaults.adapter

function respond(config: InternalAxiosRequestConfig, status: number, data: unknown = {}) {
  const response = { data, status, statusText: '', headers: {}, config }

  if (status >= 400) {
    return Promise.reject(
      new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, null, response),
    )
  }

  return Promise.resolve(response)
}

describe('http client', () => {
  const requests: { url?: string; authorization?: string }[] = []

  beforeEach(() => {
    requests.length = 0
    setAccessToken('expired')
    http.defaults.adapter = (config) => {
      const authorization = AxiosHeaders.from(config.headers).get('Authorization') as
        string | undefined
      requests.push({ url: config.url, authorization })

      if (config.url?.startsWith('/auth/')) {
        return respond(config, 401, { code: 'AUTH_INVALID_TOKEN', message: 'invalid' })
      }

      return authorization === 'Bearer fresh'
        ? respond(config, 200, { ok: true })
        : respond(config, 401, { code: 'AUTH_UNAUTHORIZED', message: 'Unauthorized' })
    }
  })

  afterEach(() => {
    http.defaults.adapter = originalAdapter
    configureAuthHandlers(null)
    setAccessToken(null)
  })

  it('attaches the access token to requests', async () => {
    setAccessToken('fresh')

    await http.get('/me')

    expect(requests[0]?.authorization).toBe('Bearer fresh')
  })

  it('refreshes once for concurrent 401 responses and retries them', async () => {
    const refresh = vi.fn<() => Promise<string | null>>(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10))
      setAccessToken('fresh')
      return 'fresh'
    })
    configureAuthHandlers({ refresh, onSessionExpired: vi.fn<() => void>() })

    const results = await Promise.all([http.get('/me'), http.get('/a'), http.get('/b')])

    expect(refresh).toHaveBeenCalledTimes(1)
    expect(results.map((result) => result.status)).toEqual([200, 200, 200])
  })

  it('reports an expired session when refresh fails', async () => {
    const onSessionExpired = vi.fn<() => void>()
    configureAuthHandlers({ refresh: async () => null, onSessionExpired })

    await expect(http.get('/me')).rejects.toMatchObject({
      status: 401,
      code: 'AUTH_UNAUTHORIZED',
    })
    expect(onSessionExpired).toHaveBeenCalledTimes(1)
  })

  it('does not retry auth endpoints or send them the access token', async () => {
    const refresh = vi.fn<() => Promise<string | null>>(async () => 'fresh')
    configureAuthHandlers({ refresh, onSessionExpired: vi.fn<() => void>() })

    const error = await http.post('/auth/login').catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).code).toBe('AUTH_INVALID_TOKEN')
    expect(refresh).not.toHaveBeenCalled()
    expect(requests[0]?.authorization).toBeUndefined()
  })
})
