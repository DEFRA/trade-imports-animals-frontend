import { describe, expect, test } from 'vitest'

import {
  eventFields,
  mergeLineFields,
  responseStatusFields,
  tenantFields,
  userFields
} from './log-fields.js'

describe('#eventFields', () => {
  test('Should put the journey id in event.reference and the reason in event.reason', () => {
    expect(
      eventFields({ journeyId: 'journey-1', reason: 'not-found' })
    ).toEqual({ event: { reference: 'journey-1', reason: 'not-found' } })
  })

  test('Should write only event.reference for a journey id with no reason', () => {
    expect(eventFields({ journeyId: 'journey-1' })).toStrictEqual({
      event: { reference: 'journey-1' }
    })
  })

  test('Should write only event.reason for a reason with no journey id', () => {
    expect(eventFields({ reason: 'not-found' })).toStrictEqual({
      event: { reason: 'not-found' }
    })
  })

  test.each([
    [{}],
    [{ journeyId: null, reason: null }],
    [{ journeyId: '', reason: '' }]
  ])('Should write no event for %o', (values) => {
    expect(eventFields(values)).toEqual({})
  })

  test('Should write no event when given nothing', () => {
    expect(eventFields()).toEqual({})
  })
})

describe('#tenantFields', () => {
  test('Should put the organisation id in tenant.id and the other values in tenant.message as name-value pairs', () => {
    expect(
      tenantFields({
        organisationId: 'org-1',
        uploadId: 'up-1',
        status: 'ready'
      })
    ).toEqual({
      tenant: { id: 'org-1', message: 'uploadId up-1, status ready' }
    })
  })

  test('Should write only tenant.id for an organisation with no other value', () => {
    expect(tenantFields({ organisationId: 'org-1' })).toStrictEqual({
      tenant: { id: 'org-1' }
    })
  })

  test('Should write only tenant.message for values with no organisation', () => {
    expect(tenantFields({ uploadId: 'up-1' })).toStrictEqual({
      tenant: { message: 'uploadId up-1' }
    })
  })

  test.each([
    [{}],
    [{ organisationId: null, uploadId: null }],
    [{ organisationId: '', uploadIds: [] }],
    [undefined]
  ])('Should write no tenant for %o', (values) => {
    expect(tenantFields(values)).toEqual({})
  })
})

describe('#userFields', () => {
  test('Should put the user id in user.id', () => {
    expect(userFields({ userId: 'user-1' })).toStrictEqual({
      user: { id: 'user-1' }
    })
  })

  test.each([[{}], [{ userId: null }], [{ userId: '' }], [undefined]])(
    'Should write no user for %o',
    (values) => {
      expect(userFields(values)).toEqual({})
    }
  )
})

describe('#responseStatusFields', () => {
  test('Should put a status code in http.response.status_code', () => {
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

describe('#mergeLineFields', () => {
  test('Should join the http request and http response into one http object, keeping both', () => {
    expect(
      mergeLineFields(
        { http: { request: { method: 'GET' } }, url: { path: '/page' } },
        { http: { response: { status_code: 502 } }, message: 'Failed' }
      )
    ).toStrictEqual({
      http: { request: { method: 'GET' }, response: { status_code: 502 } },
      url: { path: '/page' },
      message: 'Failed'
    })
  })

  test('Should join the url objects from both sides into one url object, keeping both', () => {
    expect(
      mergeLineFields(
        { url: { path: '/page' } },
        { url: { full: 'https://idp/.well-known' } }
      )
    ).toStrictEqual({
      url: { path: '/page', full: 'https://idp/.well-known' }
    })
  })

  test('Should take the winning fields for a key both sides carry, at the top level and inside a joined object', () => {
    expect(
      mergeLineFields(
        { message: 'Base', http: { response: { status_code: 200 } } },
        { message: 'Winning', http: { response: { status_code: 502 } } }
      )
    ).toStrictEqual({
      message: 'Winning',
      http: { response: { status_code: 502 } }
    })
  })

  test('Should keep fields found on only one side as they are', () => {
    expect(
      mergeLineFields({ trace: { id: 't-1' } }, { event: { reference: 'j-1' } })
    ).toStrictEqual({ trace: { id: 't-1' }, event: { reference: 'j-1' } })
  })
})
