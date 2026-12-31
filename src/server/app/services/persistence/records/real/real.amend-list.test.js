import { beforeEach, describe, expect, test, vi } from 'vitest'
import createFetchMock from 'vitest-fetch-mock'
import {
  AMEND,
  DRAFT,
  SUBMITTED
} from '../../../../engine/persistence/records.js'
import { withRequestIds } from '../../../../../common/helpers/request-context.js'
import { records } from './index.js'

const asTestOrg = (run) => withRequestIds({ organisationId: '5900001' }, run)

const fetchMocker = createFetchMock(vi)
fetchMocker.enableMocks()

const notificationsUrl = 'http://localhost:8085/notifications'

const RECORD_CREATED_AT = '2026-07-14T09:00:00'
const RECORD_ARRIVAL_DATE = '2026-07-20'
const CONSIGNOR_NAME = 'Consignor Ltd'
const CONSIGNEE_NAME = 'Consignee Ltd'

const listedNotification = (referenceNumber, status) => ({
  referenceNumber,
  status,
  concurrencyToken: 0,
  created: RECORD_CREATED_AT,
  updated: RECORD_CREATED_AT,
  commodities: [{ name: 'Cattle', commodityCode: '0102' }],
  origin: { countryCode: 'FR' },
  transport: { arrivalDate: RECORD_ARRIVAL_DATE },
  consignor: { name: CONSIGNOR_NAME },
  consignee: { name: CONSIGNEE_NAME }
})

const notificationDocument = (referenceNumber, status) => ({
  referenceNumber,
  category: 'live-animals',
  status,
  created: RECORD_CREATED_AT,
  submittedAt: status === 'SUBMITTED' ? '2026-07-14T10:00:00' : null,
  fulfilments: []
})

describe('real records adapter — amend', () => {
  beforeEach(() => {
    fetchMocker.resetMocks()
  })

  test('Should POST the amend endpoint and marshal a writable amend record', async () => {
    fetchMocker.mockResponse(
      JSON.stringify(notificationDocument('GBN-1', 'AMEND'))
    )

    const amended = await asTestOrg(() => records.amend('GBN-1'))

    const [request] = fetchMocker.requests()
    expect(request.url).toBe(`${notificationsUrl}/GBN-1/amend`)
    expect(request.method).toBe('POST')
    expect(amended.status).toBe(AMEND)
    expect(amended.submittedAt).toBeNull()
    expect(amended.createdAt).toBe(RECORD_CREATED_AT)
  })

  test('Should surface a failed amend as an error carrying the response status', async () => {
    fetchMocker.mockResponse('Conflict', { status: 409 })

    await expect(asTestOrg(() => records.amend('GBN-1'))).rejects.toThrow(
      /animals-backend refused to amend notification: 409/
    )
  })
})

describe('real records adapter — paged list', () => {
  beforeEach(() => {
    fetchMocker.resetMocks()
  })

  test('Should GET /notifications with page and sort and map each notification to a dashboard row', async () => {
    fetchMocker.mockResponse(
      JSON.stringify({
        page: 1,
        size: 20,
        totalElements: 3,
        totalPages: 1,
        content: [
          listedNotification('GBN-1', 'DRAFT'),
          listedNotification('GBN-2', 'SUBMITTED'),
          listedNotification('GBN-3', 'AMEND')
        ]
      })
    )

    const listed = await asTestOrg(() =>
      records.list({
        journeyIds: ['session-id-is-ignored-in-real-mode'],
        page: 2,
        sort: 'createdAt,asc'
      })
    )

    const [request] = fetchMocker.requests()
    expect(request.url).toBe(
      `${notificationsUrl}?page=2&sort=createdAt,asc&category=live-animals`
    )
    expect(request.method).toBe('GET')
    expect(listed).toEqual({
      page: 1,
      size: 20,
      totalElements: 3,
      totalPages: 1,
      rows: [
        {
          journeyId: 'GBN-1',
          status: DRAFT,
          createdAt: RECORD_CREATED_AT,
          submittedAt: null,
          concurrencyToken: 0,
          reference: 'GBN-1',
          commodity: { name: 'Cattle' },
          originCountryCode: 'FR',
          arrivalDate: RECORD_ARRIVAL_DATE,
          consignorName: CONSIGNOR_NAME,
          consigneeName: CONSIGNEE_NAME
        },
        {
          journeyId: 'GBN-2',
          status: SUBMITTED,
          createdAt: RECORD_CREATED_AT,
          submittedAt: null,
          concurrencyToken: 0,
          reference: 'GBN-2',
          commodity: { name: 'Cattle' },
          originCountryCode: 'FR',
          arrivalDate: RECORD_ARRIVAL_DATE,
          consignorName: CONSIGNOR_NAME,
          consigneeName: CONSIGNEE_NAME
        },
        {
          journeyId: 'GBN-3',
          status: AMEND,
          createdAt: RECORD_CREATED_AT,
          submittedAt: null,
          concurrencyToken: 0,
          reference: 'GBN-3',
          commodity: { name: 'Cattle' },
          originCountryCode: 'FR',
          arrivalDate: RECORD_ARRIVAL_DATE,
          consignorName: CONSIGNOR_NAME,
          consigneeName: CONSIGNEE_NAME
        }
      ]
    })
  })
})

describe('real records adapter — has', () => {
  beforeEach(() => {
    fetchMocker.resetMocks()
  })

  test('Should GET the notification fulfilments and return true when found and false on 404', async () => {
    fetchMocker.mockResponses(
      [JSON.stringify(notificationDocument('GBN-1', 'DRAFT')), { status: 200 }],
      ['Not Found', { status: 404 }]
    )

    expect(await asTestOrg(() => records.has('GBN-1'))).toBe(true)
    expect(await asTestOrg(() => records.has('GBN-GONE'))).toBe(false)
    const requests = fetchMocker.requests()
    expect(requests.map(({ method, url }) => ({ method, url }))).toEqual([
      { method: 'GET', url: `${notificationsUrl}/GBN-1/fulfilments` },
      { method: 'GET', url: `${notificationsUrl}/GBN-GONE/fulfilments` }
    ])
  })
})
