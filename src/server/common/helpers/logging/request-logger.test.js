import hapi from '@hapi/hapi'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

import { journeyLogArguments } from './journey-log-arguments.js'
import { requestLogger } from './request-logger.js'
import {
  ecsError,
  ecsHttpRequest,
  ecsLine,
  ecsRequestFields,
  recordCdpCheckedLines
} from '../../test-helpers/ecs-log-lines.js'
import { config } from '../../../../config/config.js'

const isLeftOutOfTheRequestLog = (path) =>
  requestLogger.options.ignoreFunc(undefined, { path })

describe('#requestLogger', () => {
  test.each([
    '/public',
    '/public/stylesheets/application.css',
    '/public/javascripts/application.js',
    '/health',
    '/favicon.ico'
  ])('Should leave %s out of the request log', (path) => {
    expect(isLeftOutOfTheRequestLog(path)).toBe(true)
  })

  test.each(['/', '/auth/sign-in', '/healthcheck', '/publications'])(
    'Should log %s',
    (path) => {
      expect(isLeftOutOfTheRequestLog(path)).toBe(false)
    }
  )
})

const PAGE_PATH = '/notifications/journey-1'
const PAGE_SHOWN = 'Page shown'
const PAGE_FAILED = 'Page failed'
const REQUEST_COMPLETED = 'Request completed'
const INFO = 'info'
const BACKEND_REFUSED = 'Backend refused'

const pageShownHandler = (request) => {
  request.logger.info(PAGE_SHOWN)
  return 'ok'
}

describe('#requestLogger lines', () => {
  const ecsLog = recordCdpCheckedLines()
  let server

  beforeAll(async () => {
    server = hapi.server()
    await server.register(requestLogger)
    server.route([
      {
        method: 'GET',
        path: '/notifications/{journeyId}',
        handler: pageShownHandler
      },
      {
        method: 'POST',
        path: '/notifications/{journeyId}',
        handler: pageShownHandler
      },
      {
        method: 'GET',
        path: '/refused',
        handler: (request) => {
          const err = Object.assign(new Error('Bad gateway'), { status: 502 })
          request.logger.warn(...journeyLogArguments({ err }, BACKEND_REFUSED))
          return 'ok'
        }
      },
      {
        method: 'GET',
        path: '/broken',
        handler: () => {
          throw new Error(PAGE_FAILED)
        }
      }
    ])
  })

  afterAll(() => server.stop({ timeout: 0 }))

  test('Should write a page line with only the request path, method and id from the request', async () => {
    await server.inject(PAGE_PATH)

    expect(ecsLog.linesWithMessage(PAGE_SHOWN)).toEqual([
      ecsLine({
        level: INFO,
        message: PAGE_SHOWN,
        fields: { url: { path: PAGE_PATH }, ...ecsRequestFields() }
      })
    ])
  })

  test('Should write the request method in capitals, so a POST is told from a GET to the same page', async () => {
    await server.inject({ method: 'POST', url: PAGE_PATH })

    expect(ecsLog.linesWithMessage(PAGE_SHOWN)).toEqual([
      ecsLine({
        level: INFO,
        message: PAGE_SHOWN,
        fields: { url: { path: PAGE_PATH }, ...ecsRequestFields('POST') }
      })
    ])
  })

  test('Should write the completed request under a fixed message, with its path, method, id, status and response time', async () => {
    await server.inject(PAGE_PATH)

    expect(ecsLog.lines().at(-1)).toEqual(
      ecsLine({
        level: INFO,
        message: REQUEST_COMPLETED,
        fields: {
          url: { path: PAGE_PATH },
          http: {
            request: ecsHttpRequest(),
            response: { status_code: 200 }
          },
          responseTime: expect.any(Number)
        }
      })
    )
  })

  test('Should write the trace id from the tracing header on the completed request, which is logged after the request has ended', async () => {
    const traceId = 'a1b2c3d4e5f60718293a4b5c6d7e8f90'

    await server.inject({
      url: PAGE_PATH,
      headers: { [config.get('tracing.header')]: traceId }
    })

    expect(ecsLog.lines().at(-1)).toEqual(
      expect.objectContaining({
        message: REQUEST_COMPLETED,
        trace: { id: traceId }
      })
    )
  })

  test('Should write a failed request as an error line under a fixed message with the error, and the completed request with status 500', async () => {
    await server.inject('/broken')

    expect(ecsLog.levelledMessages()).toEqual([
      { level: 'error', message: 'Request failed' },
      { level: INFO, message: REQUEST_COMPLETED }
    ])
    expect(ecsLog.linesAtLevel('error')).toEqual([
      ecsLine({
        level: 'error',
        message: 'Request failed',
        fields: {
          url: { path: '/broken' },
          ...ecsRequestFields(),
          error: ecsError(new Error(PAGE_FAILED))
        }
      })
    ])
    expect(ecsLog.lines().at(-1).http.response).toEqual({ status_code: 500 })
  })

  test('Should write the request and the status of an error a line carries in one http object', async () => {
    await server.inject('/refused')

    expect(ecsLog.linesWithMessage(BACKEND_REFUSED)).toEqual([
      ecsLine({
        level: 'warn',
        message: BACKEND_REFUSED,
        fields: {
          url: { path: '/refused' },
          http: {
            request: ecsHttpRequest(),
            response: { status_code: 502 }
          },
          error: ecsError(new Error('Bad gateway'))
        }
      })
    ])
  })

  test('Should write a line on the server logger with no request fields', () => {
    server.logger.info('Server line')

    expect(ecsLog.lines()).toEqual([
      ecsLine({ level: INFO, message: 'Server line' })
    ])
  })
})
