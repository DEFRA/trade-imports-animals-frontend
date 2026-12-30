import { recordRequestLogFields } from './request-log-fields.js'
import {
  ecsLine,
  cdpCheckedRecordingLogger
} from '../../test-helpers/ecs-log-lines.js'

describe('loggerOptions', () => {
  test('Should nest the request fields recorded for a child logger with the http fields the line carries', () => {
    const logger = cdpCheckedRecordingLogger()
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
      ecsLine({
        level: 'info',
        message: 'Page shown',
        fields: {
          http: { request: { method: 'GET' }, response: { status_code: 200 } },
          url: { path: '/page' }
        }
      })
    ])
  })
})
