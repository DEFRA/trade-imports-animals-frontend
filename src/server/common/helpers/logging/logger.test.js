import { createLogger, createLoggerWriting } from './logger.js'
import {
  ECS_PLATFORM_FIELDS,
  recordEcsLogLines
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

  test('Should write a line built by createLoggerWriting in the same ECS shape as the module logger', () => {
    const written = []
    createLoggerWriting((text) => written.push(JSON.parse(text)), {
      enabled: true,
      level: 'debug'
    }).debug({ server: { address: 'cache:6380' } }, 'Cache up')

    expect(written).toEqual([
      {
        ...ECS_PLATFORM_FIELDS,
        'log.level': 'debug',
        message: 'Cache up',
        server: { address: 'cache:6380' }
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
