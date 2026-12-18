import { createLogger } from './logger.js'
import {
  ecsLine,
  recordCdpCheckedLines
} from '../../test-helpers/ecs-log-lines.js'

describe('createLogger', () => {
  const ecsLog = recordCdpCheckedLines()

  test('Should write a fatal line from a child logger in ECS, with the child bindings', () => {
    createLogger()
      .child({ server: { address: 'redis:6379' } })
      .fatal('Redis unreachable')

    expect(ecsLog.lines()).toEqual([
      ecsLine({
        level: 'fatal',
        message: 'Redis unreachable',
        fields: { server: { address: 'redis:6379' } }
      })
    ])
  })

  test('Should write a line logged with hapi tags without the tags field', () => {
    createLogger().info({ tags: ['cache'] }, 'Cache up')

    expect(ecsLog.lines()).toEqual([
      ecsLine({ level: 'info', message: 'Cache up' })
    ])
  })

  test('Should write an err as the ECS error with its type, message, own code and stack trace', () => {
    const err = Object.assign(new Error('token stale'), {
      code: 'STALE_CONCURRENCY_TOKEN'
    })

    createLogger().warn({ err }, 'Save refused')

    expect(ecsLog.lines()).toEqual([
      ecsLine({
        level: 'warn',
        message: 'Save refused',
        fields: {
          error: {
            type: 'Error',
            message: 'token stale',
            code: 'STALE_CONCURRENCY_TOKEN',
            stack_trace: expect.stringMatching(/^Error: token stale\n/)
          }
        }
      })
    ])
  })

  test('Should write a numeric err code as the ECS error code text', () => {
    const err = Object.assign(new Error('The operation was aborted'), {
      code: 23
    })

    createLogger().warn({ err }, 'Call timed out')

    expect(ecsLog.lines()).toEqual([
      ecsLine({
        level: 'warn',
        message: 'Call timed out',
        fields: {
          error: {
            type: 'Error',
            message: 'The operation was aborted',
            code: '23',
            stack_trace: expect.stringMatching(
              /^Error: The operation was aborted\n/
            )
          }
        }
      })
    ])
  })

  test("Should write an err with no code of its own as the ECS error with its cause's code", () => {
    const err = new Error('fetch failed', {
      cause: Object.assign(new Error('connect refused'), {
        code: 'ECONNREFUSED'
      })
    })

    createLogger().warn({ err }, 'Call failed')

    expect(ecsLog.lines()).toEqual([
      ecsLine({
        level: 'warn',
        message: 'Call failed',
        fields: {
          error: {
            type: 'Error',
            message: 'fetch failed',
            code: 'ECONNREFUSED',
            stack_trace: expect.stringMatching(/^Error: fetch failed\n/)
          }
        }
      })
    ])
  })

  test.each([[null], ['']])(
    'Should write an err whose code is %o as the ECS error with no code',
    (code) => {
      const err = Object.assign(new Error('upstream refused'), { code })

      createLogger().warn({ err }, 'Upstream refused the save')

      expect(ecsLog.lines()).toEqual([
        ecsLine({
          level: 'warn',
          message: 'Upstream refused the save',
          fields: {
            error: {
              type: 'Error',
              message: 'upstream refused',
              stack_trace: expect.stringMatching(/^Error: upstream refused\n/)
            }
          }
        })
      ])
    }
  )

  test.each([
    ['text', 'access_denied', 'access_denied'],
    ['an object', { reason: 'denied' }, '{"reason":"denied"}']
  ])(
    'Should write an err that is %s, not an Error, as the ECS error message',
    (_kind, err, message) => {
      createLogger().error({ err }, 'Sign-in failed')

      expect(ecsLog.lines()).toEqual([
        ecsLine({
          level: 'error',
          message: 'Sign-in failed',
          fields: { error: { message } }
        })
      ])
    }
  )

  test('Should write a field named error that is not an err as it was given', () => {
    createLogger().warn({ error: { code: 'QUOTA' } }, 'Refused')

    expect(ecsLog.lines()).toEqual([
      ecsLine({
        level: 'warn',
        message: 'Refused',
        fields: { error: { code: 'QUOTA' } }
      })
    ])
  })
})
