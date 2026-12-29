import tls from 'node:tls'
import { vi } from 'vitest'

import { createServer } from '../../server.js'
import { config } from '../../../config/config.js'
import { runsIt } from '../../app/services/persistence/it-mode.js'
import { mockOidcConfig } from '../test-helpers/mock-oidc-config.js'
import { startTlsRedisCluster } from '../test-helpers/redis-cluster-tls/redis-cluster-tls.js'

vi.mock('../../../auth/get-oidc-config.js', () => ({
  getOidcConfig: vi.fn(() => Promise.resolve(mockOidcConfig))
}))

const CLUSTER_START_TIMEOUT_MS = 180_000
const valueTooLargeForTheCookie = 'x'.repeat(2048)

const clusterSessionConfig = {
  'session.cache.engine': 'redis',
  'redis.host': '127.0.0.1',
  'redis.username': '',
  'redis.useSingleInstanceCache': false,
  'redis.useTLS': true
}

const sessionRoutes = [
  {
    method: 'GET',
    path: '/test-only/session/write',
    options: { auth: false },
    handler: (request) => {
      request.yar.set('stored', request.query.value)
      return { written: true }
    }
  },
  {
    method: 'GET',
    path: '/test-only/session/read',
    options: { auth: false },
    handler: (request) => ({ stored: request.yar.get('stored') })
  }
]

const cookieOf = (response) => response.headers['set-cookie'][0].split(';')[0]

describe.skipIf(!runsIt('testcontainer'))(
  'buildRedisClient against a three-node Redis cluster with TLS, trusted through TRUSTSTORE_',
  () => {
    const originalCreateSecureContext = tls.createSecureContext
    const originalConfig = Object.fromEntries(
      Object.keys(clusterSessionConfig).map((key) => [key, config.get(key)])
    )
    let cluster
    let server

    beforeAll(async () => {
      cluster = await startTlsRedisCluster()
      vi.stubEnv('TRUSTSTORE_REDIS_CLUSTER', cluster.certificateBase64)
      for (const [key, value] of Object.entries(clusterSessionConfig)) {
        config.set(key, value)
      }
      server = await createServer()
      server.route(sessionRoutes)
      await server.initialize()
      await vi.waitFor(() => expect(server.app.cache.isReady()).toBe(true), {
        timeout: 30_000
      })
    }, CLUSTER_START_TIMEOUT_MS)

    afterAll(async () => {
      await server?.stop({ timeout: 0 })
      await cluster?.stop()
      tls.createSecureContext = originalCreateSecureContext
      vi.unstubAllEnvs()
      for (const [key, value] of Object.entries(originalConfig)) {
        config.set(key, value)
      }
    })

    test('writes a session on one request and reads it back on the next', async () => {
      const written = await server.inject({
        method: 'GET',
        url: `/test-only/session/write?value=${valueTooLargeForTheCookie}`
      })
      const read = await server.inject({
        method: 'GET',
        url: '/test-only/session/read',
        headers: { cookie: cookieOf(written) }
      })

      expect({ written: written.result, read: read.result }).toEqual({
        written: { written: true },
        read: { stored: valueTooLargeForTheCookie }
      })
    })
  }
)
