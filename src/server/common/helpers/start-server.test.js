import { getDefaultAutoSelectFamilyAttemptTimeout } from 'node:net'
import Wreck from '@hapi/wreck'

import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
  vi
} from 'vitest'
import { statusCodes } from '../constants/status-codes.js'
import { mockOidcConfig } from '../test-helpers/mock-oidc-config.js'
import { restoreConfigAfterEach } from '../test-helpers/restore-config-after-each.js'
import { config } from '../../../config/config.js'
import {
  ECS_PLATFORM_FIELDS,
  ecsLine,
  recordCdpCheckedLines
} from '../test-helpers/ecs-log-lines.js'

vi.mock('../../../auth/get-oidc-config.js', () => ({
  getOidcConfig: vi.fn(() => Promise.resolve(mockOidcConfig))
}))

async function createServerThatInitialisesOnStart(createRealServer) {
  const server = await createRealServer()
  server.start = () => server.initialize()
  return server
}

vi.mock('../../server.js', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    createServer: vi.fn(() =>
      createServerThatInitialisesOnStart(actual.createServer)
    )
  }
})

import { startServer } from './start-server.js'
import { createServer } from '../../server.js'

const SERVER_STARTED_MESSAGE = 'Server started successfully'
const SERVER_STOPPED_MESSAGE = 'Server stopped'
const WRECK_AGENT_MESSAGE =
  'Wreck plain-HTTP calls use the retrying keep-alive agent'

describe('#startServer', () => {
  describe('When server starts', () => {
    let server
    let keepAliveWhenStarted
    restoreConfigAfterEach(['httpProxy'])

    beforeEach(() => {
      config.set('httpProxy', null)
    })

    beforeAll(async () => {
      config.set('httpProxy', null)
      server = await startServer()
      keepAliveWhenStarted = Wreck.agents.http.keepAlive
    })

    afterAll(async () => {
      await server?.stop({ timeout: 0 })
    })

    test('answers the health check with 200 and success once started', async () => {
      const { result, statusCode } = await server.inject({
        method: 'GET',
        url: '/health'
      })

      expect(result).toEqual({ message: 'success' })
      expect(statusCode).toBe(statusCodes.ok)
    })

    test('gives each address of a host one second to connect before trying the next', () => {
      expect(getDefaultAutoSelectFamilyAttemptTimeout()).toBe(1000)
    })

    test('installs a keep-alive agent for Wreck calls made without an agent', () => {
      expect(keepAliveWhenStarted).toBe(true)
    })
  })

  describe('When no HTTP proxy is configured', () => {
    const ecsLog = recordCdpCheckedLines()
    restoreConfigAfterEach(['httpProxy'])

    test('logs once that the retrying keep-alive agent is installed', async () => {
      config.set('httpProxy', null)

      const server = await startServer()
      await server.stop({ timeout: 0 })

      expect(ecsLog.linesWithMessage(WRECK_AGENT_MESSAGE)).toEqual([
        {
          ...ECS_PLATFORM_FIELDS,
          'log.level': 'info',
          message: WRECK_AGENT_MESSAGE
        }
      ])
    })
  })

  describe('When the start is logged', () => {
    const ecsLog = recordCdpCheckedLines()
    restoreConfigAfterEach(['port'])

    test("Should log one start line with the server's port in tenant.message", async () => {
      config.set('port', 0)

      const server = await startServer()
      await server.stop({ timeout: 0 })

      expect(ecsLog.linesWithMessage(SERVER_STARTED_MESSAGE)).toEqual([
        ecsLine({
          level: 'info',
          message: SERVER_STARTED_MESSAGE,
          fields: { tenant: { message: `port ${server.info.port}` } }
        })
      ])
      expect(ecsLog.levelledMessages()).toEqual([
        { level: 'info', message: WRECK_AGENT_MESSAGE },
        { level: 'info', message: 'Using Catbox Memory session cache' },
        { level: 'info', message: 'Request metrics registered' },
        { level: 'info', message: 'Checking 0 CA certificate configurations' },
        { level: 'info', message: 'Loaded 0 CA certificates' },
        { level: 'info', message: SERVER_STARTED_MESSAGE },
        { level: 'info', message: SERVER_STOPPED_MESSAGE }
      ])
    })
  })

  describe('When the server stops', () => {
    const ecsLog = recordCdpCheckedLines()

    test('writes one whole schema-clean line saying so', async () => {
      const server = await startServer()
      await server.stop({ timeout: 0 })

      expect(ecsLog.linesWithMessage(SERVER_STOPPED_MESSAGE)).toEqual([
        {
          ...ECS_PLATFORM_FIELDS,
          'log.level': 'info',
          message: SERVER_STOPPED_MESSAGE
        }
      ])
    })
  })

  describe('When an HTTP proxy is configured', () => {
    const ecsLog = recordCdpCheckedLines()
    restoreConfigAfterEach(['httpProxy'])

    test('logs once that Wreck keeps its own agent, without the proxy URL', async () => {
      config.set('httpProxy', 'http://proxy.test:3128')

      const server = await startServer()
      await server.stop({ timeout: 0 })

      const lines = ecsLog.linesWithMessage(
        'HTTP proxy configured; Wreck keeps its own agent'
      )
      expect(lines).toEqual([
        {
          ...ECS_PLATFORM_FIELDS,
          'log.level': 'info',
          message: 'HTTP proxy configured; Wreck keeps its own agent'
        }
      ])
    })
  })

  describe('When server start fails', () => {
    test('Should propagate createServer errors', async () => {
      vi.mocked(createServer).mockRejectedValueOnce(
        new Error('Server failed to start')
      )

      await expect(startServer()).rejects.toThrow('Server failed to start')
    })
  })
})
