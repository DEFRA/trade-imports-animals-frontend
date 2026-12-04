import { describe, expect, test } from 'vitest'

import {
  journeyEventFields,
  responseStatusFields,
  uploadFields
} from './log-fields.js'

describe('#journeyEventFields', () => {
  test('Should put the journey id in event.reference and the reason in event.reason', () => {
    expect(
      journeyEventFields({ journeyId: 'journey-1', reason: 'not-found' })
    ).toEqual({ event: { reference: 'journey-1', reason: 'not-found' } })
  })

  test('Should write only event.reference for a journey id with no reason', () => {
    expect(journeyEventFields({ journeyId: 'journey-1' })).toStrictEqual({
      event: { reference: 'journey-1' }
    })
  })

  test('Should write only event.reason for a reason with no journey id', () => {
    expect(journeyEventFields({ reason: 'not-found' })).toStrictEqual({
      event: { reason: 'not-found' }
    })
  })

  test.each([[{}], [{ journeyId: null, reason: null }]])(
    'Should write no event for %o',
    (values) => {
      expect(journeyEventFields(values)).toEqual({})
    }
  )

  test('Should write no event when given nothing', () => {
    expect(journeyEventFields()).toEqual({})
  })
})

describe('#uploadFields', () => {
  test('Should put the upload id and status in the cdp-uploader fields', () => {
    expect(uploadFields({ uploadId: 'up-1', uploadStatus: 'ready' })).toEqual({
      'cdp-uploader': { uploadId: 'up-1', uploadStatus: 'ready' }
    })
  })

  test('Should leave out a missing status', () => {
    expect(uploadFields({ uploadId: 'up-1' })).toStrictEqual({
      'cdp-uploader': { uploadId: 'up-1' }
    })
  })

  test('Should write nothing with neither an upload id nor a status', () => {
    expect(uploadFields({})).toEqual({})
  })

  test('Should write nothing when given nothing', () => {
    expect(uploadFields()).toEqual({})
  })
})

describe('#responseStatusFields', () => {
  test('Should put a status code in http.response.status_code and a response time in http.response.response_time', () => {
    expect(responseStatusFields(503, 120)).toStrictEqual({
      http: { response: { status_code: 503, response_time: 120 } }
    })
  })

  test('Should write only http.response.status_code for a status code with no response time', () => {
    expect(responseStatusFields(503)).toStrictEqual({
      http: { response: { status_code: 503 } }
    })
  })

  test.each([[null], ['503']])(
    'Should write nothing for %o, which is not a status code',
    (status) => {
      expect(responseStatusFields(status)).toEqual({})
    }
  )
})
