import hapi from '@hapi/hapi'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'

import { requestLogger } from './request-logger.js'
import {
  ECS_PLATFORM_FIELDS,
  ecsError,
  ecsRequestFields,
  recordEcsLogLines
} from '../../test-helpers/ecs-log-lines.js'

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
const INFO = 'info'

describe('#requestLogger lines', () => {
  const ecsLog = recordEcsLogLines()
  let server

  beforeAll(async () => {
    server = hapi.server()
    await server.register(requestLogger)
    server.route([
      {
        method: 'GET',
        path: '/notifications/{journeyId}',
        handler: (request) => {
          request.logger.info(PAGE_SHOWN)
          return 'ok'
        }
      },
      {
        method: 'POST',
        path: '/notifications/{journeyId}',
        handler: (request) => {
          request.logger.info(PAGE_SHOWN)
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
      {
        ...ECS_PLATFORM_FIELDS,
        'log.level': INFO,
        message: PAGE_SHOWN,
        url: { path: PAGE_PATH },
        ...ecsRequestFields()
      }
    ])
  })

  test('Should write the request method in capitals, so a POST is told from a GET to the same page', async () => {
    await server.inject({ method: 'POST', url: PAGE_PATH })

    expect(ecsLog.linesWithMessage(PAGE_SHOWN)).toEqual([
      {
        ...ECS_PLATFORM_FIELDS,
        'log.level': INFO,
        message: PAGE_SHOWN,
        url: { path: PAGE_PATH },
        ...ecsRequestFields('POST')
      }
    ])
  })

  test('Should write the completed request with its path, status and response time', async () => {
    await server.inject(PAGE_PATH)

    expect(ecsLog.lines().at(-1)).toEqual({
      ...ECS_PLATFORM_FIELDS,
      'log.level': INFO,
      message: expect.stringMatching(
        /^\[response\] get \/notifications\/journey-1 200 \(\d+ms\)$/
      ),
      url: { path: PAGE_PATH },
      ...ecsRequestFields(),
      http: {
        response: { status_code: 200, response_time: expect.any(Number) }
      }
    })
  })

  test('Should write a failed request as an error line with the error, and the completed request with status 500', async () => {
    await server.inject('/broken')

    expect(ecsLog.levelledMessages()).toEqual([
      { level: 'error', message: PAGE_FAILED },
      {
        level: INFO,
        message: expect.stringMatching(/^\[response\] get \/broken 500 /)
      }
    ])
    expect(ecsLog.linesAtLevel('error')).toEqual([
      {
        ...ECS_PLATFORM_FIELDS,
        'log.level': 'error',
        message: PAGE_FAILED,
        url: { path: '/broken' },
        ...ecsRequestFields(),
        error: ecsError(PAGE_FAILED)
      }
    ])
  })
})
