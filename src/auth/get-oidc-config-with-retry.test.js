import { vi } from 'vitest'
import { getOidcConfigWithRetry } from './get-oidc-config-with-retry.js'
import { isErrorLogged } from '../server/common/helpers/logging/logged-error.js'
import { config } from '../config/config.js'
import { defraIdDiscoveryCall } from '../server/common/test-helpers/defra-id-network.js'
import { recordEmfDocuments } from '../server/common/test-helpers/emf-documents.js'
import { restoreConfigAfterEach } from '../server/common/test-helpers/restore-config-after-each.js'
import {
  ECS_PLATFORM_FIELDS,
  ecsError,
  recordingLogger
} from '../server/common/test-helpers/ecs-log-lines.js'

const wreckGetMock = vi.hoisted(() => vi.fn())
const getTraceIdMock = vi.hoisted(() => vi.fn())

vi.mock('@hapi/wreck', () => ({
  default: { get: wreckGetMock }
}))

vi.mock('@defra/hapi-tracing', () => ({
  getTraceId: getTraceIdMock
}))

function timedOut() {
  const error = new AggregateError(
    [new Error('connect ETIMEDOUT 127.0.0.1:3007')],
    'ETIMEDOUT'
  )
  error.code = 'ETIMEDOUT'
  return error
}

describe('getOidcConfigWithRetry', () => {
  const discoveryUrl =
    'https://defra-id-stub/idp/.well-known/openid-configuration'
  const payload = { authorization_endpoint: 'https://defra-id-stub/auth' }
  const failedDiscoveryCall = { ...defraIdDiscoveryCall, failure: 1 }
  const successfulDiscoveryCall = { ...defraIdDiscoveryCall, failure: 0 }

  const emf = recordEmfDocuments()
  restoreConfigAfterEach(['defraId.oidcDiscoveryUrl'])
  let logger

  beforeEach(() => {
    vi.useFakeTimers()
    wreckGetMock.mockReset()
    getTraceIdMock.mockReset()

    config.set('defraId.oidcDiscoveryUrl', discoveryUrl)
    getTraceIdMock.mockReturnValue('test-trace-id')

    logger = recordingLogger()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  test('returns the discovery document without retrying when the first call succeeds', async () => {
    wreckGetMock.mockResolvedValue({ payload })

    await expect(getOidcConfigWithRetry(logger)).resolves.toEqual(payload)

    expect(wreckGetMock).toHaveBeenCalledTimes(1)
    expect(logger.entries).toEqual([])
  })

  test('retries after a timeout, returns the document once the provider answers, and records a failed then a successful defra-id openid-configuration call', async () => {
    wreckGetMock
      .mockRejectedValueOnce(timedOut())
      .mockResolvedValueOnce({ payload })

    const result = getOidcConfigWithRetry(logger)
    let settled = false
    const tracked = result.then((value) => {
      settled = true
      return value
    })

    await vi.advanceTimersByTimeAsync(999)
    expect(settled).toBe(false)

    await vi.advanceTimersByTimeAsync(1)

    await expect(tracked).resolves.toEqual(payload)
    expect(wreckGetMock).toHaveBeenCalledTimes(2)
    expect(logger.entries).toEqual([
      {
        ...ECS_PLATFORM_FIELDS,
        'log.level': 'warn',
        message: 'OIDC discovery failed, retrying',
        tenant: { message: 'attempt 1' },
        url: { full: discoveryUrl },
        error: {
          type: 'AggregateError',
          message: 'ETIMEDOUT',
          code: 'ETIMEDOUT',
          stack_trace: expect.stringMatching(/^AggregateError: ETIMEDOUT/)
        }
      }
    ])
    await vi.waitFor(() =>
      expect(emf.externalCalls()).toEqual([
        failedDiscoveryCall,
        successfulDiscoveryCall
      ])
    )
  })

  test('gives up only after the full 1s, 2s and 4s backoff, logs the discovery URL and final attempt, throws an error, and records four failed defra-id openid-configuration calls, marked as logged', async () => {
    wreckGetMock.mockRejectedValue(timedOut())

    const result = getOidcConfigWithRetry(logger)
    let settled = false
    const tracked = result.catch((error) => {
      settled = true
      return error
    })

    await vi.advanceTimersByTimeAsync(6999)
    expect(settled).toBe(false)

    await vi.advanceTimersByTimeAsync(1)
    const error = await tracked

    expect(error.message).toBe('OIDC discovery failed')
    expect(error.cause.code).toBe('ETIMEDOUT')
    expect(isErrorLogged(error)).toBe(true)
    expect(wreckGetMock).toHaveBeenCalledTimes(4)
    expect(
      logger.entries.map(({ 'log.level': level, message, tenant, url }) => [
        level,
        message,
        tenant,
        url
      ])
    ).toEqual([
      [
        'warn',
        'OIDC discovery failed, retrying',
        { message: 'attempt 1' },
        { full: discoveryUrl }
      ],
      [
        'warn',
        'OIDC discovery failed, retrying',
        { message: 'attempt 2' },
        { full: discoveryUrl }
      ],
      [
        'warn',
        'OIDC discovery failed, retrying',
        { message: 'attempt 3' },
        { full: discoveryUrl }
      ],
      [
        'error',
        'OIDC discovery failed',
        { message: 'attempt 4' },
        { full: discoveryUrl }
      ]
    ])
    expect(logger.entries[3]).toEqual({
      ...ECS_PLATFORM_FIELDS,
      'log.level': 'error',
      message: 'OIDC discovery failed',
      tenant: { message: 'attempt 4' },
      url: { full: discoveryUrl },
      error: ecsError(timedOut())
    })
    await vi.waitFor(() =>
      expect(emf.externalCalls()).toEqual(Array(4).fill(failedDiscoveryCall))
    )
  })
})
