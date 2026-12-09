import { createLogger } from './logger.js'
import { recordRequestLogFields } from './request-log-fields.js'
import {
  ECS_PLATFORM_FIELDS,
  recordEcsLogLines,
  recordingLogger
} from '../../test-helpers/ecs-log-lines.js'

describe('createLogger', () => {
  const ecsLog = recordEcsLogLines()

  test('Should write a fatal line from a child logger in ECS, with the child bindings', () => {
    createLogger()
      .child({ server: { address: 'redis:6379' } })
      .fatal('Redis unreachable')

    expect(ecsLog.lines()).toEqual([
      {
        ...ECS_PLATFORM_FIELDS,
        'log.level': 'fatal',
        message: 'Redis unreachable',
        server: { address: 'redis:6379' }
      }
    ])
  })

  test('Should write a module logger line in the ECS shape', () => {
    createLogger().info({ server: { address: 'cache:6380' } }, 'Cache up')

    expect(ecsLog.lines()).toEqual([
      {
        ...ECS_PLATFORM_FIELDS,
        'log.level': 'info',
        message: 'Cache up',
        server: { address: 'cache:6380' }
      }
    ])
  })

  test('Should nest the request fields recorded for a child logger with the http fields the line carries', () => {
    const logger = recordingLogger()
    const requestLogger = logger.child({})
    recordRequestLogFields(requestLogger, {
      http: { request: { method: 'GET' } },
      url: { path: '/page' }
    })

    requestLogger.info(
      { http: { response: { status_code: 200 } } },
      'Page shown'
    )

    expect(logger.entries).toEqual([
      {
        ...ECS_PLATFORM_FIELDS,
        'log.level': 'info',
        message: 'Page shown',
        http: { request: { method: 'GET' }, response: { status_code: 200 } },
        url: { path: '/page' }
      }
    ])
  })

  test('Should write an err as the ECS error with its type, message, own code and stack trace', () => {
    const err = Object.assign(new Error('token stale'), {
      code: 'STALE_CONCURRENCY_TOKEN'
    })

    createLogger().warn({ err }, 'Save refused')

    expect(ecsLog.lines()[0].error).toEqual({
      type: 'Error',
      message: 'token stale',
      code: 'STALE_CONCURRENCY_TOKEN',
      stack_trace: expect.stringMatching(/^Error: token stale\n/)
    })
  })

  test.each([
    ['text', 'access_denied', 'access_denied'],
    ['an object', { reason: 'denied' }, '{"reason":"denied"}']
  ])(
    'Should write an err that is %s, not an Error, as the ECS error message',
    (_kind, err, message) => {
      createLogger().error({ err }, 'Sign-in failed')

      expect(ecsLog.lines()).toEqual([
        {
          ...ECS_PLATFORM_FIELDS,
          'log.level': 'error',
          message: 'Sign-in failed',
          error: { message }
        }
      ])
    }
  )

  test('Should write a field named error that is not an err as it was given', () => {
    createLogger().warn({ error: { code: 'QUOTA' } }, 'Refused')

    expect(ecsLog.lines()[0].error).toEqual({ code: 'QUOTA' })
  })
})
