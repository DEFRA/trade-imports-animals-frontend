import { recordRequestLogFields } from './request-log-fields.js'
import {
  ECS_PLATFORM_FIELDS,
  recordingLogger
} from '../../test-helpers/ecs-log-lines.js'

describe('loggerOptions', () => {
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
})
