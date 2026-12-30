import { beforeEach, describe, expect, it, vi } from 'vitest'
import createFetchMock from 'vitest-fetch-mock'
import {
  AMEND,
  DELETED,
  DRAFT,
  SUBMITTED
} from '../../../../engine/persistence/records.js'
import { assembleFulfilments } from '../../../../bridge/assemble-fulfilments.js'
import { obligationSet } from '../../../../model/obligations/manifest.js'
import {
  decodePersistedFulfilment,
  encodeEvaluatorFulfilments
} from '../fulfilment-codec/index.js'
import { fulfilmentToNotification } from '../mapper.js'
import { isRecoverableBackendError } from '../errors.js'
import { isErrorLogged } from '../../../../../common/helpers/logging/logged-error.js'
import { withRequestIds } from '../../../../../common/helpers/request-context.js'
import {
  backendRefusalLine,
  ecsLine,
  recordCdpCheckedLines
} from '../../../../../common/test-helpers/ecs-log-lines.js'
import { withSetContext } from '../../../../shared/set-context.js'
import { SET_ID as GERMINAL_PRODUCTS } from '../../../../sets/germinal-products/set.js'
import { mapStatus, records } from './index.js'

const LIVE_ANIMALS_CATEGORY = 'live-animals'
const GERMINAL_PRODUCTS_CATEGORY = 'germinal-products'
const DEFAULT_TEST_ORG = '5900001'
const LIST_TEST_ORG = '5900042'
const SIGNED_IN_USER_ID = '2100010101'

const asOrganisation = (organisationId, run) =>
  withRequestIds({ organisationId }, run)

const asDefaultOrganisation = (run) => asOrganisation(DEFAULT_TEST_ORG, run)

const asSignedInUser = (run) =>
  withRequestIds(
    { organisationId: DEFAULT_TEST_ORG, userId: SIGNED_IN_USER_ID },
    run
  )

const fetchMocker = createFetchMock(vi)
fetchMocker.enableMocks()

const backendBaseUrl = 'http://localhost:8085'
const notificationsUrl = `${backendBaseUrl}/notifications`
const journeyId = 'GBN-AG-26-ABC123'
const createdAt = '2026-07-23T09:00:00Z'
const submittedTimestamp = '2026-07-23T10:00:00Z'
const actor = {
  id: '2100010101',
  source: 'dynamics-contact',
  userType: 'B2C',
  displayName: 'Andrew Farmer',
  organisationId: '5900001',
  onBehalfOfOrganisationId: '5900002'
}

const canonical = ({
  referenceNumber = journeyId,
  category = LIVE_ANIMALS_CATEGORY,
  fulfilments = [],
  status = 'DRAFT',
  submittedAt = null,
  concurrencyToken = 0
} = {}) => ({
  referenceNumber,
  category,
  fulfilments,
  status,
  created: createdAt,
  answersDifferFromSubmitted: false,
  submittedAt,
  concurrencyToken
})

const jsonOf = (request) => request.clone().json()

const backendAnswersServerError = () =>
  fetchMocker.mockResponse('Server Error', {
    status: 500,
    statusText: 'Internal Server Error'
  })

describe('real records adapter — canonical fulfilment boundary', () => {
  const ecsLog = recordCdpCheckedLines()

  beforeEach(() => {
    fetchMocker.resetMocks()
  })

  it('Should map every backend lifecycle status and reject contract drift', () => {
    expect(mapStatus('DRAFT')).toBe(DRAFT)
    expect(mapStatus('SUBMITTED')).toBe(SUBMITTED)
    expect(mapStatus('AMEND')).toBe(AMEND)
    expect(mapStatus('DELETED')).toBe(DELETED)
    expect(() => mapStatus('UNKNOWN')).toThrow(
      /Unknown backend fulfilment status "UNKNOWN"/
    )
  })

  it('Should create a notification via POST /notifications with an empty fulfilments payload', async () => {
    fetchMocker.mockResponse(JSON.stringify(canonical()), { status: 200 })

    const created = await asDefaultOrganisation(() => records.create())

    const requests = fetchMocker.requests()
    expect(requests.map(({ method, url }) => ({ method, url }))).toEqual([
      { method: 'POST', url: notificationsUrl }
    ])
    expect(await jsonOf(requests[0])).toEqual({
      notification: { category: LIVE_ANIMALS_CATEGORY, fulfilments: [] }
    })
    expect(created).toEqual({
      journeyId,
      status: DRAFT,
      createdAt,
      submittedAt: null,
      concurrencyToken: 0,
      fulfilment: {},
      answersDifferFromSubmitted: false
    })
  })

  it('Should include actor in the create request body when provided', async () => {
    fetchMocker.mockResponse(JSON.stringify(canonical()), { status: 200 })

    await asDefaultOrganisation(() => records.create(actor))

    expect(await jsonOf(fetchMocker.requests()[0])).toEqual({
      notification: { category: LIVE_ANIMALS_CATEGORY, fulfilments: [] },
      actor
    })
  })

  it('Should classify the adapter fetch failure shape, but not programming errors, as recoverable', async () => {
    fetchMocker.mockResponse('Unavailable', {
      status: 503,
      statusText: 'Service Unavailable'
    })

    let surfaced
    try {
      await asDefaultOrganisation(() => records.create())
    } catch (error) {
      surfaced = error
    }

    expect(surfaced).toMatchObject({
      name: 'BackendRequestError',
      status: 503,
      statusText: 'Service Unavailable'
    })
    expect(isRecoverableBackendError(surfaced)).toBe(true)
    expect(isRecoverableBackendError(new Error('plain failure'))).toBe(false)
    expect(
      isRecoverableBackendError(new TypeError('programming failure'))
    ).toBe(false)
  })

  it('Should load and decode the canonical persisted fulfilment directly', async () => {
    const { countryOfOrigin, numberOfAnimals } = obligationSet()
    const encoded = [
      { obligationId: countryOfOrigin.id, value: 'FR' },
      {
        obligationId: numberOfAnimals.id,
        records: [{ fulfilmentId: 'line0', value: 5 }]
      }
    ]
    fetchMocker.mockResponse(
      JSON.stringify(canonical({ fulfilments: encoded }))
    )

    const loaded = await asDefaultOrganisation(() =>
      records.load({ journeyId })
    )

    const [request] = fetchMocker.requests()
    expect(request.url).toBe(`${notificationsUrl}/${journeyId}/fulfilments`)
    expect(request.method).toBe('GET')
    expect(loaded.fulfilment).toEqual(decodePersistedFulfilment(encoded))
    expect(fetchMocker.requests()).toHaveLength(1)
  })

  it.each([
    [404, 'Not Found'],
    [403, 'Forbidden']
  ])(
    'Should return undefined when the fulfilment GET returns %s',
    async (status, body) => {
      fetchMocker.mockResponse(body, { status })

      const loaded = await asDefaultOrganisation(() =>
        records.load({ journeyId })
      )

      const [request] = fetchMocker.requests()
      expect(request.url).toBe(`${notificationsUrl}/${journeyId}/fulfilments`)
      expect(request.method).toBe('GET')
      expect(loaded).toBeUndefined()
    }
  )

  it('Should log one warn line with the journey as event.reference, the organisation as tenant.id, the user as user.id and the status as http.response.status_code, when the fulfilment GET returns 403', async () => {
    fetchMocker.mockResponse('Forbidden', { status: 403 })

    const loaded = await asSignedInUser(() => records.load({ journeyId }))

    expect(loaded).toBeUndefined()
    expect(ecsLog.linesBesideExternalCalls()).toEqual([
      ecsLine({
        level: 'warn',
        message: 'Backend refused fulfilment read',
        fields: {
          http: { response: { status_code: 403 } },
          event: { reference: journeyId },
          tenant: { id: DEFAULT_TEST_ORG },
          user: { id: SIGNED_IN_USER_ID }
        }
      })
    ])
  })

  it('Should log no line beside the external call when the fulfilment GET returns 404', async () => {
    fetchMocker.mockResponse('Not Found', { status: 404 })

    const loaded = await asDefaultOrganisation(() =>
      records.load({ journeyId })
    )

    expect(loaded).toBeUndefined()
    expect(ecsLog.linesBesideExternalCalls()).toEqual([])
  })
})

describe('real records adapter — set category', () => {
  const ecsLog = recordCdpCheckedLines()

  beforeEach(() => {
    fetchMocker.resetMocks()
  })

  it('Should answer another set notification as not found and log one warn line with the journey as event.reference, the organisation as tenant.id and the stored category and requesting set in tenant.message', async () => {
    fetchMocker.mockResponse(
      JSON.stringify(canonical({ category: GERMINAL_PRODUCTS_CATEGORY }))
    )

    const loaded = await asDefaultOrganisation(() =>
      records.load({ journeyId })
    )

    expect(loaded).toBeUndefined()
    expect(ecsLog.linesBesideExternalCalls()).toEqual([
      ecsLine({
        level: 'warn',
        message:
          'Backend returned a notification of another set, answered as not found',
        fields: {
          event: { reference: journeyId },
          tenant: {
            id: DEFAULT_TEST_ORG,
            message: `category ${GERMINAL_PRODUCTS_CATEGORY}, setId ${LIVE_ANIMALS_CATEGORY}`
          }
        }
      })
    ])
  })

  it('Should answer a live animals notification as not found inside the germinal products set and log one warn line with the journey as event.reference, the organisation as tenant.id and the stored category and requesting set in tenant.message', async () => {
    fetchMocker.mockResponse(
      JSON.stringify(canonical({ category: LIVE_ANIMALS_CATEGORY }))
    )

    const loaded = await withSetContext(GERMINAL_PRODUCTS, () =>
      asDefaultOrganisation(() => records.load({ journeyId }))
    )

    expect(loaded).toBeUndefined()
    expect(ecsLog.linesBesideExternalCalls()).toEqual([
      ecsLine({
        level: 'warn',
        message:
          'Backend returned a notification of another set, answered as not found',
        fields: {
          event: { reference: journeyId },
          tenant: {
            id: DEFAULT_TEST_ORG,
            message: `category ${LIVE_ANIMALS_CATEGORY}, setId ${GERMINAL_PRODUCTS_CATEGORY}`
          }
        }
      })
    ])
  })

  it('Should treat a notification with no category as not found rather than assume a set', async () => {
    fetchMocker.mockResponse(JSON.stringify(canonical({ category: null })))

    const loaded = await asDefaultOrganisation(() =>
      records.load({ journeyId })
    )

    expect(loaded).toBeUndefined()
  })

  it('Should list in the germinal products category inside the germinal products set', async () => {
    fetchMocker.mockResponse(
      JSON.stringify({
        content: [],
        page: 1,
        size: 20,
        totalElements: 0,
        totalPages: 0
      })
    )

    await withSetContext(GERMINAL_PRODUCTS, () =>
      asDefaultOrganisation(() => records.list({}))
    )

    expect(fetchMocker.requests()[0].url).toBe(
      `${notificationsUrl}?page=1&sort=arrivalDate,desc&category=germinal-products`
    )
  })

  it('Should create in the germinal products category inside the germinal products set', async () => {
    fetchMocker.mockResponse(
      JSON.stringify(canonical({ category: GERMINAL_PRODUCTS_CATEGORY })),
      { status: 200 }
    )

    await withSetContext(GERMINAL_PRODUCTS, () =>
      asDefaultOrganisation(() => records.create())
    )

    expect(await jsonOf(fetchMocker.requests()[0])).toEqual({
      notification: { category: GERMINAL_PRODUCTS_CATEGORY, fulfilments: [] }
    })
  })
})

describe('real records adapter — fulfilment writes', () => {
  beforeEach(() => {
    fetchMocker.resetMocks()
  })

  it('Should PUT the notification in a single call carrying both notification-shape fields and the fulfilments payload', async () => {
    const snapshot = assembleFulfilments({
      countryOfOrigin: 'FR',
      commodityLines: [
        {
          commodityCode: '0102',
          speciesLatinName: 'Bos taurus',
          numberOfAnimalsQuantity: '5',
          numberOfPackages: '2'
        }
      ]
    })
    const encoded = encodeEvaluatorFulfilments(snapshot)
    fetchMocker.mockResponse(
      JSON.stringify(canonical({ fulfilments: encoded })),
      { status: 200 }
    )

    const saved = await asDefaultOrganisation(() =>
      records.replaceFulfilment(journeyId, snapshot, {
        known: { journeyId, status: DRAFT, concurrencyToken: 3 }
      })
    )

    const requests = fetchMocker.requests()
    expect(requests.map(({ method, url }) => ({ method, url }))).toEqual([
      { method: 'PUT', url: `${notificationsUrl}/${journeyId}` }
    ])
    expect(await jsonOf(requests[0])).toEqual({
      notification: {
        referenceNumber: journeyId,
        concurrencyToken: 3,
        ...fulfilmentToNotification(snapshot, journeyId),
        fulfilments: encoded
      }
    })
    expect(
      (await jsonOf(requests[0])).notification.commodities[0].species[0]
        .noOfAnimals
    ).toBe('5')
    expect(saved.fulfilment).toEqual(snapshot)
  })

  it('Should throw when the notification PUT returns a non-ok status', async () => {
    backendAnswersServerError()

    await expect(
      asDefaultOrganisation(() =>
        records.replaceFulfilment(
          journeyId,
          assembleFulfilments({ countryOfOrigin: 'FR' }),
          { known: { journeyId, status: DRAFT, concurrencyToken: 0 } }
        )
      )
    ).rejects.toMatchObject({
      name: 'BackendRequestError',
      status: 500
    })
  })

  it('Should include actor on the notification PUT when provided', async () => {
    const snapshot = assembleFulfilments({ countryOfOrigin: 'FR' })
    const encoded = encodeEvaluatorFulfilments(snapshot)
    fetchMocker.mockResponse(
      JSON.stringify(canonical({ fulfilments: encoded })),
      { status: 200 }
    )

    await asDefaultOrganisation(() =>
      records.replaceFulfilment(journeyId, snapshot, {
        known: { journeyId, status: DRAFT },
        actor
      })
    )

    expect(await jsonOf(fetchMocker.requests()[0])).toEqual({
      notification: {
        referenceNumber: journeyId,
        ...fulfilmentToNotification(snapshot, journeyId),
        fulfilments: encoded
      },
      actor
    })
  })

  it.each([
    [SUBMITTED, 'submitted'],
    [DELETED, 'deleted']
  ])('Should block writes to a %s journey', async (status, label) => {
    await expect(
      records.replaceFulfilment(
        journeyId,
        {},
        {
          known: { journeyId, status }
        }
      )
    ).rejects.toThrow(`is ${label} — writes blocked`)
    expect(fetchMocker.requests()).toEqual([])
  })
})

describe('real records adapter — lifecycle and list', () => {
  beforeEach(() => {
    fetchMocker.resetMocks()
  })

  it('Should POST every lifecycle transition to the notifications endpoint', async () => {
    fetchMocker.mockResponses(
      [
        JSON.stringify(
          canonical({
            status: 'SUBMITTED',
            submittedAt: submittedTimestamp
          })
        ),
        { status: 200 }
      ],
      [JSON.stringify(canonical({ status: 'AMEND' })), { status: 200 }],
      [
        JSON.stringify(
          canonical({
            status: 'SUBMITTED',
            submittedAt: submittedTimestamp
          })
        ),
        { status: 200 }
      ]
    )

    const { submitted, amended, restored } = await asDefaultOrganisation(
      async () => ({
        submitted: await records.submit(journeyId, actor, 4),
        amended: await records.amend(journeyId, actor),
        restored: await records.cancelAmend(journeyId, actor)
      })
    )

    const requests = fetchMocker.requests()
    expect(requests.map(({ method, url }) => ({ method, url }))).toEqual([
      {
        method: 'POST',
        url: `${notificationsUrl}/${journeyId}/submit?concurrencyToken=4`
      },
      { method: 'POST', url: `${notificationsUrl}/${journeyId}/amend` },
      { method: 'POST', url: `${notificationsUrl}/${journeyId}/cancel-amend` }
    ])
    expect(await jsonOf(requests[0])).toEqual(actor)
    expect(await jsonOf(requests[1])).toEqual(actor)
    expect(await jsonOf(requests[2])).toEqual(actor)
    expect(submitted.status).toBe(SUBMITTED)
    expect(submitted.submittedAt).toBe(submittedTimestamp)
    expect(amended.status).toBe(AMEND)
    expect(amended.submittedAt).toBeNull()
    expect(restored.status).toBe(SUBMITTED)
    expect(restored.submittedAt).toBe(submittedTimestamp)
  })

  it.each([undefined, null])(
    'Should refuse to submit without a concurrencyToken (%s) and send nothing',
    async (concurrencyToken) => {
      await expect(
        records.submit(journeyId, actor, concurrencyToken)
      ).rejects.toThrow(
        `submit requires a concurrencyToken for notification ${journeyId}`
      )
      expect(fetchMocker.requests()).toHaveLength(0)
    }
  )

  it('Should reject a stale-token submit with the 409 status and STALE_CONCURRENCY_TOKEN code', async () => {
    fetchMocker.mockResponse(
      JSON.stringify({ code: 'STALE_CONCURRENCY_TOKEN' }),
      { status: 409 }
    )

    await expect(
      asDefaultOrganisation(() => records.submit(journeyId, actor, 4))
    ).rejects.toMatchObject({
      code: 'STALE_CONCURRENCY_TOKEN',
      status: 409
    })
    expect(fetchMocker.requests()[0].url).toBe(
      `${notificationsUrl}/${journeyId}/submit?concurrencyToken=4`
    )
  })

  it('Should copy with the source concurrencyToken as a query parameter (WYSIWYG guarantee)', async () => {
    const copiedJourneyId = 'GBN-AG-26-COPIED'
    fetchMocker.mockResponse(
      JSON.stringify(
        canonical({ referenceNumber: copiedJourneyId, status: 'DRAFT' })
      ),
      { status: 201 }
    )

    const copied = await asDefaultOrganisation(() =>
      records.copy(journeyId, 7, actor)
    )

    const [request] = fetchMocker.requests()
    expect(request.url).toBe(
      `${notificationsUrl}/${journeyId}/copy?concurrencyToken=7`
    )
    expect(request.method).toBe('POST')
    expect(request.headers.has('Idempotency-Key')).toBe(false)
    expect(await jsonOf(request)).toEqual(actor)
    expect(copied).toMatchObject({
      journeyId: copiedJourneyId,
      status: DRAFT
    })
  })

  it('Should POST soft-delete with the actor as the body', async () => {
    fetchMocker.mockResponse(JSON.stringify(canonical({ status: 'DELETED' })), {
      status: 200
    })

    const deleted = await asDefaultOrganisation(() =>
      records.softDelete(journeyId, actor)
    )

    const requests = fetchMocker.requests()
    expect(requests.map(({ method, url }) => ({ method, url }))).toEqual([
      { method: 'POST', url: `${notificationsUrl}/${journeyId}/soft-delete` }
    ])
    expect(requests[0].headers.has('Idempotency-Key')).toBe(false)
    expect(await jsonOf(requests[0])).toEqual(actor)
    expect(deleted.status).toBe(DELETED)
  })

  it('Should throw when the notifications list request returns a non-ok status', async () => {
    backendAnswersServerError()

    await expect(
      asDefaultOrganisation(() =>
        records.list({ page: 1, sort: 'createdAt,asc' })
      )
    ).rejects.toMatchObject({
      name: 'BackendRequestError',
      status: 500
    })
  })

  it('Should pass an exact reference filter on the notifications list request', async () => {
    fetchMocker.mockResponse(
      JSON.stringify({
        page: 1,
        size: 20,
        totalElements: 0,
        totalPages: 0,
        content: []
      })
    )

    await asDefaultOrganisation(() =>
      records.list({
        page: 1,
        sort: 'createdAt,asc',
        referenceNumber: journeyId
      })
    )

    const [request] = fetchMocker.requests()
    expect(request.url).toBe(
      `${notificationsUrl}?page=1&sort=createdAt,asc&category=live-animals&referenceNumber=${journeyId}`
    )
    expect(request.method).toBe('GET')
  })

  it("Should send the reader's organisation to the backend", async () => {
    fetchMocker.mockResponse(
      JSON.stringify({
        page: 1,
        size: 20,
        totalElements: 0,
        totalPages: 0,
        content: []
      })
    )

    await asOrganisation(LIST_TEST_ORG, () => records.list({ page: 1 }))

    const [request] = fetchMocker.requests()
    expect(request.headers.get('Trade-Imports-Organisation-Id')).toBe(
      LIST_TEST_ORG
    )
  })
})

describe('real records adapter — backend refusals', () => {
  const ecsLog = recordCdpCheckedLines()

  beforeEach(() => {
    fetchMocker.resetMocks()
  })

  it('Should log one warn line naming the operation and status in its error, with the journey as event.reference, the organisation as tenant.id and the signed-in user as user.id, when the backend refuses the notification PUT', async () => {
    fetchMocker.mockResponse('Unprocessable', {
      status: 422,
      statusText: 'Unprocessable Entity'
    })

    await asSignedInUser(() =>
      records.replaceFulfilment(
        journeyId,
        assembleFulfilments({ countryOfOrigin: 'FR' }),
        { known: { journeyId, status: DRAFT, concurrencyToken: 0 } }
      )
    ).catch((error) => error)

    expect(ecsLog.linesAtLevel('warn')).toEqual([
      backendRefusalLine({
        tenant: { id: DEFAULT_TEST_ORG },
        status: 422,
        user: { id: SIGNED_IN_USER_ID },
        event: { reference: journeyId },
        error: {
          message:
            'animals-backend refused to replace notification: 422 Unprocessable Entity'
        }
      })
    ])
  })

  it('Should reject a refused copy marked as logged, and log one warn line with the refusal code as error.code and the journey as event.reference', async () => {
    fetchMocker.mockResponse(
      JSON.stringify({ code: 'STALE_CONCURRENCY_TOKEN' }),
      { status: 409, statusText: 'Conflict' }
    )

    const surfaced = await asDefaultOrganisation(() =>
      records.copy(journeyId, 7, actor)
    ).catch((error) => error)

    expect(isErrorLogged(surfaced)).toBe(true)
    expect(ecsLog.linesAtLevel('warn')).toEqual([
      backendRefusalLine({
        tenant: { id: DEFAULT_TEST_ORG },
        status: 409,
        event: { reference: journeyId },
        error: {
          message: 'animals-backend refused to copy notification: 409 Conflict',
          code: 'STALE_CONCURRENCY_TOKEN'
        }
      })
    ])
  })

  it('Should reject a 409 submit whose body is not JSON marked as logged and without a code or cause, and log the unread refusal code with its status then the refusal, each with its error and the journey as event.reference', async () => {
    fetchMocker.mockResponse('Conflict', {
      status: 409,
      statusText: 'Conflict'
    })

    const surfaced = await asSignedInUser(() =>
      records.submit(journeyId, actor, 4)
    ).catch((error) => error)

    expect(surfaced).toMatchObject({ name: 'BackendRequestError', status: 409 })
    expect(surfaced.code).toBeUndefined()
    expect(surfaced.cause).toBeUndefined()
    expect(isErrorLogged(surfaced)).toBe(true)
    expect(ecsLog.linesAtLevel('warn')).toEqual([
      ecsLine({
        level: 'warn',
        message: 'Backend refusal code could not be read',
        fields: {
          http: { response: { status_code: 409 } },
          event: { reference: journeyId },
          tenant: { id: DEFAULT_TEST_ORG },
          user: { id: SIGNED_IN_USER_ID },
          error: {
            type: 'SyntaxError',
            message: `Unexpected token 'C', "Conflict" is not valid JSON`,
            stack_trace: expect.stringMatching(/^SyntaxError: /)
          }
        }
      }),
      backendRefusalLine({
        tenant: { id: DEFAULT_TEST_ORG },
        status: 409,
        user: { id: SIGNED_IN_USER_ID },
        event: { reference: journeyId },
        error: {
          message:
            'animals-backend refused to submit notification: 409 Conflict'
        }
      })
    ])
  })

  it('Should log one warn line with its error and no event.reference when the backend refuses a create', async () => {
    fetchMocker.mockResponse('Bad Request', {
      status: 400,
      statusText: 'Bad Request'
    })

    await asDefaultOrganisation(() => records.create(actor)).catch(
      (error) => error
    )

    expect(ecsLog.linesAtLevel('warn')).toEqual([
      backendRefusalLine({
        tenant: { id: DEFAULT_TEST_ORG },
        status: 400,
        error: {
          message:
            'animals-backend refused to create notification: 400 Bad Request'
        }
      })
    ])
  })

  it('Should log one warn line with the reference as event.reference when the backend refuses a list filtered by reference', async () => {
    backendAnswersServerError()

    await expect(
      asDefaultOrganisation(() =>
        records.list({ page: 1, referenceNumber: journeyId })
      )
    ).rejects.toThrow()

    expect(ecsLog.linesBesideExternalCalls()).toEqual([
      backendRefusalLine({
        tenant: { id: DEFAULT_TEST_ORG },
        status: 500,
        event: { reference: journeyId },
        error: {
          message:
            'animals-backend refused to list notifications: 500 Internal Server Error'
        }
      })
    ])
  })

  it('Should log one warn line with no event.reference when the backend refuses an unfiltered list', async () => {
    backendAnswersServerError()

    await expect(
      asDefaultOrganisation(() => records.list({ page: 1 }))
    ).rejects.toThrow()

    expect(ecsLog.linesBesideExternalCalls()).toEqual([
      backendRefusalLine({
        tenant: { id: DEFAULT_TEST_ORG },
        status: 500,
        error: {
          message:
            'animals-backend refused to list notifications: 500 Internal Server Error'
        }
      })
    ])
  })
})
