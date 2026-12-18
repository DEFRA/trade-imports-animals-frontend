import { describe, expect, test } from 'vitest'

import { createLogger } from '../helpers/logging/logger.js'
import {
  cdpCheckedRecordingLogger,
  reasonsCdpWouldNotKeepTheLine,
  recordCdpCheckedLines
} from './ecs-log-lines.js'

const lineWith = (fields) =>
  JSON.stringify({
    '@timestamp': '2026-12-04T10:00:00.000Z',
    'log.level': 'info',
    message: 'Page shown',
    ...fields
  })

describe('#reasonsCdpWouldNotKeepTheLine', () => {
  test('Should give no reason for a line holding only fields CDP keeps', () => {
    expect(
      reasonsCdpWouldNotKeepTheLine(
        lineWith({
          event: { reference: 'journey-1', reason: 'not-found' },
          tenant: { id: '5900001', message: 'uploadId up-1' },
          user: { id: 'user-1' },
          http: {
            request: { method: 'GET', id: '1:abc' },
            response: { status_code: 503 }
          },
          url: { path: '/notifications' },
          trace: { id: 'trace-1' },
          error: { type: 'Error', message: 'boom' }
        })
      )
    ).toEqual([])
  })

  test('Should name a flat http.request.method as dropped', () => {
    expect(
      reasonsCdpWouldNotKeepTheLine(lineWith({ 'http.request.method': 'GET' }))
    ).toEqual(['dropped http.request.method'])
  })

  test('Should name a field CDP does not keep as dropped', () => {
    expect(
      reasonsCdpWouldNotKeepTheLine(
        lineWith({ 'cdp-fields': { uploadId: 'up-1' } })
      )
    ).toEqual(['dropped cdp-fields/uploadId'])
  })

  test('Should name a value of the wrong type as rejected', () => {
    expect(
      reasonsCdpWouldNotKeepTheLine(
        lineWith({ event: { duration: 'a long time' } })
      )
    ).toEqual([
      'not indexed, rejected',
      'rejected, event.duration: expected long, got string "a long time"'
    ])
  })

  test('Should give no reason for a dropped event.dataset', () => {
    expect(
      reasonsCdpWouldNotKeepTheLine(lineWith({ 'event.dataset': 'Animals' }))
    ).toEqual([])
  })

  test('Should name a repeated top-level key', () => {
    const repeatedHttp =
      '{"message":"Page shown","http":{"request":{"method":"GET"}},"http":{"response":{"status_code":200}}}'

    expect(reasonsCdpWouldNotKeepTheLine(repeatedHttp)).toEqual([
      'repeated key http'
    ])
  })

  test.each([
    ['a closing brace', 'Page shown }'],
    ['a closing bracket', 'Page shown ]'],
    ['an escaped quote before a brace', 'Page "}" shown'],
    ['an escaped quote before a colon', 'Page ": shown']
  ])(
    'Should give no reason for a line whose message holds %s',
    (_name, message) => {
      expect(
        reasonsCdpWouldNotKeepTheLine(
          lineWith({
            message,
            error: { message: 'boom' },
            tenant: { message: 'uploadId up-1' }
          })
        )
      ).toEqual([])
    }
  )

  test('Should name a top-level key repeated after a string holding an opening brace', () => {
    const repeatedHttpAfterABrace =
      '{"message":"Page {shown","http":{"request":{"method":"GET"}},"http":{"response":{"status_code":200}}}'

    expect(reasonsCdpWouldNotKeepTheLine(repeatedHttpAfterABrace)).toEqual([
      'repeated key http'
    ])
  })

  test('Should not count a key nested under two different top-level keys as repeated', () => {
    expect(
      reasonsCdpWouldNotKeepTheLine(
        lineWith({
          event: { reference: 'journey-1' },
          tenant: { id: '5900001' },
          error: { message: 'boom' },
          http: { request: { id: '1:abc' } }
        })
      )
    ).toEqual([])
  })
})

const takeFailureMessagesRecordedOn = (task) => {
  const messages = (task.result.errors ?? []).map(({ message }) => message)
  task.result.errors = []
  task.result.state = 'run'
  return messages
}

const DROPPED_FIELD_MESSAGE = 'Upload shown'
const DROPPED_FIELD_CHECK_FAILURE = `what CDP would not keep of "${DROPPED_FIELD_MESSAGE}": expected [ 'dropped cdp-fields/uploadId' ] to deeply equal []`

describe('#cdpCheckedRecordingLogger', () => {
  test('Should fail the running test with the CDP check on a line CDP would not keep whole', ({
    task
  }) => {
    cdpCheckedRecordingLogger().info(
      { 'cdp-fields': { uploadId: 'up-1' } },
      DROPPED_FIELD_MESSAGE
    )

    expect(takeFailureMessagesRecordedOn(task)).toEqual([
      DROPPED_FIELD_CHECK_FAILURE
    ])
  })
})

describe('#recordCdpCheckedLines', () => {
  recordCdpCheckedLines()

  test('Should fail the running test with the CDP check on a line CDP would not keep whole', ({
    task
  }) => {
    createLogger().info(
      { 'cdp-fields': { uploadId: 'up-1' } },
      DROPPED_FIELD_MESSAGE
    )

    expect(takeFailureMessagesRecordedOn(task)).toEqual([
      DROPPED_FIELD_CHECK_FAILURE
    ])
  })
})
