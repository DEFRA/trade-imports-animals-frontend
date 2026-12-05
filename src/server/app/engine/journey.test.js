import { ecsLine } from '../../common/test-helpers/ecs-log-lines.js'
import { tenantFields } from '../../common/helpers/logging/log-fields.js'
import { SET_ID } from '../../../../test/fixtures/index.js'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import createFetchMock from 'vitest-fetch-mock'
import {
  amendableJourney,
  cancelAmendJourney,
  copyJourney,
  currentJourney,
  amendJourney,
  listKnownJourneys,
  replaceJourneyFulfilment,
  softDeleteJourney,
  startJourney
} from './journey.js'
import { store } from './store.js'
import { configureRecords } from './persistence/records.js'
import {
  configureSession,
  flowOnlyAnswersCookie,
  knownJourneysCookie
} from './persistence/session.js'
import { configureReadyForCheckYourAnswers, get } from './read.js'
import { records as recordsStub } from '../services/persistence/records/stub/index.js'
import { records as recordsReal } from '../services/persistence/records/real/index.js'
import { notificationsUrl } from '../services/persistence/records/real/config.js'
import { assembleFulfilments } from '../bridge/assemble-fulfilments.js'
import { encodeEvaluatorFulfilments } from '../services/persistence/records/fulfilment-codec/index.js'
import { session as sessionStub } from '../services/persistence/session/stub.js'
import {
  actWithSessionOrganisation,
  authenticatedActor,
  authenticatedCredentials,
  backendJourneyId,
  backendNotification,
  completeNotification,
  expectOneLogged,
  journeyRequest,
  recordingH
} from './test-support.js'
import { obligationSet } from '../model/obligations/manifest.js'

const { countryOfOrigin, carriedOnCopy } = obligationSet()

const JOURNEY_ACTION_REFUSED_MESSAGE = 'Journey action refused'

const fetchMocker = createFetchMock(vi)
fetchMocker.enableMocks()

const jsonOf = (request) => request.clone().json()

const submittedJourney = async () => {
  const journey = await store.create()
  await store.submit(journey.journeyId)
  return journey.journeyId
}

const useStubRecords = async () => {
  configureRecords(SET_ID, recordsStub)
  configureSession(SET_ID, sessionStub)
  configureReadyForCheckYourAnswers(SET_ID, () => false)
  await store.clear()
}

describe('#currentJourney', () => {
  beforeEach(useStubRecords)

  it('Should create only through startJourney and add the real record id to the known list', async () => {
    const h = recordingH()
    const journey = await startJourney(
      journeyRequest(undefined, { knownJourneyIds: [] }),
      h
    )

    expect(await store.has(journey.journeyId)).toBe(true)
    expect(h.cookies[knownJourneysCookie()]).toEqual([journey.journeyId])
  })

  it('Should resolve two URL-selected journeys independently in one shared session', async () => {
    const journeyA = await store.create()
    const journeyB = await store.create()
    await store.seedAnswers(journeyA.journeyId, { countryOfOrigin: 'FR' })
    await store.seedAnswers(journeyB.journeyId, { countryOfOrigin: 'DE' })
    const known = [journeyA.journeyId, journeyB.journeyId]

    const loadedA = await currentJourney(
      journeyRequest(journeyA.journeyId, { knownJourneyIds: known }),
      recordingH()
    )
    const loadedB = await currentJourney(
      journeyRequest(journeyB.journeyId, { knownJourneyIds: known }),
      recordingH()
    )

    expect(loadedA.fulfilment).toEqual({ [countryOfOrigin.id]: 'FR' })
    expect(loadedB.fulfilment).toEqual({ [countryOfOrigin.id]: 'DE' })
  })

  it('Should assemble each URL-selected journey answers with its own flow-only state', async () => {
    const journeyA = await store.create()
    const journeyB = await store.create()
    await store.seedAnswers(journeyA.journeyId, { countryOfOrigin: 'FR' })
    await store.seedAnswers(journeyB.journeyId, { countryOfOrigin: 'DE' })
    const known = [journeyA.journeyId, journeyB.journeyId]
    const flowOnly = {
      [journeyA.journeyId]: { declaration: 'confirmed' },
      [journeyB.journeyId]: { declaration: '' }
    }
    const requestA = journeyRequest(journeyA.journeyId, {
      knownJourneyIds: known
    })
    const requestB = journeyRequest(journeyB.journeyId, {
      knownJourneyIds: known
    })
    requestA.state[flowOnlyAnswersCookie()] = flowOnly
    requestB.state[flowOnlyAnswersCookie()] = flowOnly

    const viewA = await get(requestA, recordingH())
    const viewB = await get(requestB, recordingH())

    expect(viewA.answers).toMatchObject({
      countryOfOrigin: 'FR',
      declaration: 'confirmed'
    })
    expect(viewB.answers).toMatchObject({
      countryOfOrigin: 'DE',
      declaration: ''
    })
  })

  it('Should return Boom 404 for an id-less or unknown journey URL', async () => {
    const known = ['known-but-not-requested']

    await expect(
      currentJourney(
        journeyRequest(undefined, { knownJourneyIds: known }),
        recordingH()
      )
    ).rejects.toMatchObject({
      isBoom: true,
      output: { statusCode: 404 }
    })
    await expect(
      currentJourney(
        journeyRequest('unknown', { knownJourneyIds: known }),
        recordingH()
      )
    ).rejects.toMatchObject({
      isBoom: true,
      output: { statusCode: 404 }
    })
  })

  it('Should 404 a known id whose persisted record no longer exists', async () => {
    await expect(
      currentJourney(
        journeyRequest('gone-1234', { knownJourneyIds: ['gone-1234'] }),
        recordingH()
      )
    ).rejects.toMatchObject({
      isBoom: true,
      output: { statusCode: 404 }
    })
  })

  it('Should load a referenced journey the session does not yet know, record it as known and log the registration once', async () => {
    const journey = await store.create()
    const h = recordingH()
    const request = journeyRequest(journey.journeyId, { knownJourneyIds: [] })

    const loaded = await currentJourney(request, h)

    expect(loaded.journeyId).toBe(journey.journeyId)
    expect(h.cookies[knownJourneysCookie()]).toContain(journey.journeyId)
    expectOneLogged(request.logger, {
      level: 'info',
      fields: { event: { reference: journey.journeyId } },
      message: 'Notification added to the known journeys of this session'
    })
  })
})

describe('#amendableJourney', () => {
  beforeEach(useStubRecords)

  const expectAmendRefusedWithStatus = async (journeyId, status) => {
    const request = journeyRequest(journeyId, { knownJourneyIds: [journeyId] })

    const journey = await amendableJourney(request, recordingH(), journeyId)

    expect(journey).toBeUndefined()
    expect((await store.get(journeyId)).status).toBe(status)
    expectOneLogged(request.logger, {
      level: 'info',
      fields: {
        event: { reference: journeyId, reason: 'not-editable' },
        ...tenantFields({ action: 'Amend', status })
      },
      message: JOURNEY_ACTION_REFUSED_MESSAGE
    })
  }

  it('Should refuse a deleted notification, leave it deleted and log the refusal once with its status', async () => {
    const journey = await store.create()
    await recordsStub.softDelete(journey.journeyId)

    await expectAmendRefusedWithStatus(journey.journeyId, 'deleted')
  })

  it('Should refuse a draft notification, leave it draft and log the refusal once with its status', async () => {
    const journey = await store.create()

    await expectAmendRefusedWithStatus(journey.journeyId, 'draft')
  })

  it('Should refuse a notification already being amended, leave it in Amend and log the refusal once with its status', async () => {
    const journeyId = await submittedJourney()
    await recordsStub.amend(journeyId)

    await expectAmendRefusedWithStatus(journeyId, 'amend')
  })
})

describe('#amendableJourney against the backend', () => {
  beforeEach(() => {
    configureRecords(SET_ID, recordsReal)
    configureSession(SET_ID, sessionStub)
    fetchMocker.resetMocks()
  })

  it('Should refuse an id the backend does not hold, log it and send no amend request', async () => {
    fetchMocker.mockResponse('Not Found', { status: 404 })
    const request = journeyRequest(backendJourneyId, { knownJourneyIds: [] })

    const journey = await actWithSessionOrganisation(request, async () =>
      amendableJourney(request, recordingH(), backendJourneyId)
    )

    expect(journey).toBeUndefined()
    expect(
      fetchMocker.requests().map(({ method, url }) => ({ method, url }))
    ).toEqual([
      {
        method: 'GET',
        url: `${notificationsUrl}/${backendJourneyId}/fulfilments`
      }
    ])
    expectOneLogged(request.logger, {
      level: 'info',
      fields: {
        event: { reference: backendJourneyId, reason: 'not-found' },
        ...tenantFields({ action: 'Amend' })
      },
      message: JOURNEY_ACTION_REFUSED_MESSAGE
    })
  })
})

describe('#amendJourney', () => {
  beforeEach(useStubRecords)

  it('Should open a submitted notification the session has not opened for amending and add it to the known list', async () => {
    const journeyId = await submittedJourney()
    const h = recordingH()
    const request = journeyRequest(journeyId, { knownJourneyIds: [] })
    const journey = await amendableJourney(request, h, journeyId)

    const editable = await amendJourney(request, h, journey)

    expect(editable.status).toBe('amend')
    expect((await store.get(journeyId)).status).toBe('amend')
    expect(h.cookies[knownJourneysCookie()]).toEqual([journeyId])
  })

  it('Should load the journey only once across a POST’s eligibility check and its amend write', async () => {
    const journeyId = await submittedJourney()
    const loadSpy = vi.spyOn(recordsStub, 'load')
    const request = journeyRequest(journeyId, { knownJourneyIds: [journeyId] })
    const h = recordingH()

    const journey = await amendableJourney(request, h, journeyId)
    await amendJourney(request, h, journey)

    expect(loadSpy).toHaveBeenCalledTimes(1)
    loadSpy.mockRestore()
  })
})

describe('#copyJourney', () => {
  beforeEach(useStubRecords)

  it('Should copy a submitted notification the session has not opened into a new draft, leave the source submitted and remember the copy', async () => {
    const sourceId = await submittedJourney()
    const { concurrencyToken } = await store.get(sourceId)
    const h = recordingH()

    const copied = await copyJourney(
      journeyRequest(sourceId, { knownJourneyIds: [] }),
      h,
      sourceId,
      concurrencyToken
    )

    expect(copied.status).toBe('draft')
    expect((await store.get(copied.journeyId)).status).toBe('draft')
    expect((await store.get(sourceId)).status).toBe('submitted')
    expect(h.cookies[knownJourneysCookie()]).toEqual([copied.journeyId])
  })

  it('Should refuse a source the store does not hold and log the refusal once', async () => {
    const request = journeyRequest('unknown', { knownJourneyIds: [] })

    const copied = await copyJourney(request, recordingH(), 'unknown', 'unused')

    expect(copied).toBeUndefined()
    expectOneLogged(request.logger, {
      level: 'info',
      fields: {
        event: { reference: 'unknown', reason: 'not-found' },
        ...tenantFields({ action: 'Copy' })
      },
      message: JOURNEY_ACTION_REFUSED_MESSAGE
    })
  })

  it('Should hold only the carried trade answers after copying a fully answered submitted notification', async () => {
    const source = await store.create()
    await store.seedAnswers(source.journeyId, completeNotification())
    const submitted = await store.submit(source.journeyId)

    const copied = await copyJourney(
      journeyRequest(source.journeyId, { knownJourneyIds: [] }),
      recordingH(),
      source.journeyId,
      submitted.concurrencyToken
    )

    const loaded = await store.get(copied.journeyId)
    const complete = completeNotification()
    const expectedCarriedIds = carriedOnCopy.filter((name) => name in complete)

    expect(Object.keys(loaded.answers).sort()).toEqual(
      expectedCarriedIds.sort()
    )
    expect(loaded.answers.countryOfOrigin).toBe(complete.countryOfOrigin)
    expect(loaded.answers.regionOfOriginCodeRequirement).toBe(
      complete.regionOfOriginCodeRequirement
    )
    expect(loaded.answers.regionOfOriginCode).toBe(complete.regionOfOriginCode)
    expect(loaded.answers.internalReferenceNumber).toBe(
      complete.internalReferenceNumber
    )
    expect(loaded.answers.reasonForImport).toBe(complete.reasonForImport)
    expect(loaded.answers.purposeInInternalMarket).toBe(
      complete.purposeInInternalMarket
    )
    expect(loaded.answers.containsUnweanedAnimals).toBe(
      complete.containsUnweanedAnimals
    )
    expect(loaded.answers.animalsCertifiedFor).toBe(
      complete.animalsCertifiedFor
    )
    expect(loaded.answers.countyParishHoldingCph).toBe(
      complete.countyParishHoldingCph
    )
    expect(loaded.answers.consignor).toEqual(complete.consignor)
    expect(loaded.answers.consignee).toEqual(complete.consignee)
    expect(loaded.answers.importer).toEqual(complete.importer)
    expect(loaded.answers.placeOfOrigin).toEqual(complete.placeOfOrigin)
    expect(loaded.answers.placeOfDestination).toEqual(
      complete.placeOfDestination
    )
    expect(loaded.answers.commodityLines).toEqual([
      {
        commodityCode: complete.commodityLines[0].commodityCode,
        speciesLatinName: complete.commodityLines[0].speciesLatinName,
        speciesCommonName: complete.commodityLines[0].speciesCommonName
      }
    ])
  })
})

describe('#copyJourney against the backend', () => {
  beforeEach(() => {
    configureRecords(SET_ID, recordsReal)
    configureSession(SET_ID, sessionStub)
    fetchMocker.resetMocks()
  })

  const copyJourneyId = 'GBN-AG-26-COPY01'
  const SERVICE_UNAVAILABLE_BODY = 'Service unavailable'

  const copyFulfilmentsAndPutRequests = (copyId = backendJourneyId) => [
    {
      method: 'GET',
      url: `${notificationsUrl}/${backendJourneyId}/fulfilments`
    },
    {
      method: 'POST',
      url: `${notificationsUrl}/${backendJourneyId}/copy?concurrencyToken=7`
    },
    { method: 'PUT', url: `${notificationsUrl}/${copyId}` }
  ]
  const copyCarryFailedMessage =
    'Copying notification failed to carry its answers — removing the copy'

  const copyRemovalFailedMessage =
    'Removing a copy whose carried-answers write failed also failed'

  const copyBackendNotification = (overrides) =>
    backendNotification({ journeyId: copyJourneyId, ...overrides })

  const requestsSent = () =>
    fetchMocker.requests().map(({ method, url }) => ({ method, url }))

  const attemptCopy = (request) =>
    actWithSessionOrganisation(request, async () =>
      copyJourney(request, recordingH(), backendJourneyId, 7)
    )

  it('Should remove the copy and rethrow when the carried-answers write fails', async () => {
    fetchMocker.mockResponses(
      [backendNotification(), { status: 200 }],
      [copyBackendNotification(), { status: 200 }],
      [SERVICE_UNAVAILABLE_BODY, { status: 503 }],
      [copyBackendNotification({ status: 'DELETED' }), { status: 200 }]
    )
    const request = journeyRequest(backendJourneyId, {
      knownJourneyIds: [backendJourneyId]
    })

    await expect(attemptCopy(request)).rejects.toThrow()

    expect(requestsSent()).toEqual([
      ...copyFulfilmentsAndPutRequests(copyJourneyId),
      {
        method: 'POST',
        url: `${notificationsUrl}/${copyJourneyId}/soft-delete`
      }
    ])
    expectOneLogged(request.logger, {
      level: 'warn',
      fields: {
        event: { reference: backendJourneyId },
        ...tenantFields({ copyJourneyId })
      },
      message: copyCarryFailedMessage
    })
  })

  it('Should log the copy that could not be removed under its own journey id', async () => {
    const softDeleteError = new Error('soft delete dropped')
    fetchMocker.mockResponseOnce(backendNotification())
    fetchMocker.mockResponseOnce(copyBackendNotification())
    fetchMocker.mockResponseOnce(SERVICE_UNAVAILABLE_BODY, { status: 503 })
    fetchMocker.mockRejectOnce(softDeleteError)
    const request = journeyRequest(backendJourneyId, {
      knownJourneyIds: [backendJourneyId]
    })

    await expect(attemptCopy(request)).rejects.toThrow()

    expect(request.logger.entries).toEqual([
      ecsLine({
        level: 'warn',
        fields: {
          event: { reference: backendJourneyId },
          ...tenantFields({ copyJourneyId })
        },
        message: copyCarryFailedMessage
      }),
      ecsLine({
        level: 'warn',
        fields: {
          event: { reference: copyJourneyId },
          ...tenantFields({ sourceJourneyId: backendJourneyId }),
          error: {
            type: 'Error',
            message: 'soft delete dropped',
            stack_trace: expect.stringMatching(/^Error: soft delete dropped/)
          }
        },
        message: copyRemovalFailedMessage
      })
    ])
  })

  it('Should still carry the error when the carried-answers write fails with one not already logged', async () => {
    const unloggedError = new Error('network dropped mid-request')
    fetchMocker.mockResponseOnce(backendNotification())
    fetchMocker.mockResponseOnce(copyBackendNotification())
    fetchMocker.mockRejectOnce(unloggedError)
    fetchMocker.mockResponseOnce(copyBackendNotification({ status: 'DELETED' }))
    const request = journeyRequest(backendJourneyId, {
      knownJourneyIds: [backendJourneyId]
    })

    await expect(attemptCopy(request)).rejects.toThrow(unloggedError)

    expectOneLogged(request.logger, {
      level: 'warn',
      fields: {
        event: { reference: backendJourneyId },
        ...tenantFields({ copyJourneyId }),
        error: {
          type: 'Error',
          message: 'network dropped mid-request',
          stack_trace: expect.stringMatching(/^Error: network dropped/)
        }
      },
      message: copyCarryFailedMessage
    })
  })

  it('Should keep the copy drafted when registering it in the session fails', async () => {
    fetchMocker.mockResponses(
      [backendNotification(), { status: 200 }],
      [backendNotification(), { status: 200 }],
      [backendNotification(), { status: 200 }]
    )
    const sessionWriteError = new Error('session write failed')
    const addKnownJourney = vi
      .spyOn(sessionStub, 'addKnownJourney')
      .mockRejectedValueOnce(sessionWriteError)
    const request = journeyRequest(backendJourneyId, {
      knownJourneyIds: [backendJourneyId]
    })

    await expect(attemptCopy(request)).rejects.toThrow(sessionWriteError)

    expect(requestsSent()).toEqual(copyFulfilmentsAndPutRequests())
    addKnownJourney.mockRestore()
  })
})

describe('#cancelAmendJourney and #softDeleteJourney', () => {
  beforeEach(useStubRecords)

  it('Should cancel an amendment only for a session-known journey', async () => {
    const knownId = await submittedJourney()
    const unknownId = await submittedJourney()
    await recordsStub.amend(knownId)
    await recordsStub.amend(unknownId)
    const request = journeyRequest(knownId, { knownJourneyIds: [knownId] })

    const restored = await cancelAmendJourney(request, recordingH(), knownId)
    const refused = await cancelAmendJourney(request, recordingH(), unknownId)

    expect(restored.status).toBe('submitted')
    expect((await store.get(knownId)).status).toBe('submitted')
    expect(refused).toBeUndefined()
    expect((await store.get(unknownId)).status).toBe('amend')
  })

  it('Should soft-delete only a session-known journey', async () => {
    const knownJourney = await store.create()
    const unknownJourney = await store.create()
    const request = journeyRequest(knownJourney.journeyId)

    const deleted = await softDeleteJourney(
      request,
      recordingH(),
      knownJourney.journeyId
    )
    const refused = await softDeleteJourney(
      request,
      recordingH(),
      unknownJourney.journeyId
    )

    expect(deleted.status).toBe('deleted')
    expect((await store.get(knownJourney.journeyId)).status).toBe('deleted')
    expect(refused).toBeUndefined()
    expect((await store.get(unknownJourney.journeyId)).status).toBe('draft')
  })
})

describe('#listKnownJourneys', () => {
  beforeEach(useStubRecords)

  it("Should list only the session's known journeys", async () => {
    const knownJourney = await store.create()
    await store.create()
    const request = journeyRequest(knownJourney.journeyId)

    const { rows } = await listKnownJourneys(request, { page: 1 })

    expect(rows.map((row) => row.journeyId)).toEqual([knownJourney.journeyId])
  })
})

describe('#listKnownJourneys against the backend', () => {
  beforeEach(() => {
    configureRecords(SET_ID, recordsReal)
    fetchMocker.resetMocks()
  })

  it('Should send the signed-in organisation on the list request', async () => {
    const sessionOrg = '5900077'
    fetchMocker.mockResponse(
      JSON.stringify({
        page: 2,
        size: 20,
        totalElements: 0,
        totalPages: 0,
        content: []
      })
    )

    const request = journeyRequest(backendJourneyId, {
      knownJourneyIds: [backendJourneyId],
      auth: {
        isAuthenticated: true,
        credentials: { ...authenticatedCredentials, organisationId: sessionOrg }
      }
    })

    await actWithSessionOrganisation(request, async () =>
      listKnownJourneys(request, { page: 2 })
    )

    const [backendRequest] = fetchMocker.requests()
    expect(backendRequest.url).toBe(
      `${notificationsUrl}?page=2&sort=arrivalDate,desc`
    )
    expect(backendRequest.headers.get('Trade-Imports-Organisation-Id')).toBe(
      sessionOrg
    )
  })
})

describe('backend requests carry the authenticated actor', () => {
  beforeEach(() => {
    configureRecords(SET_ID, recordsReal)
    configureSession(SET_ID, sessionStub)
    fetchMocker.resetMocks()
    fetchMocker.mockResponse(backendNotification({ status: 'SUBMITTED' }))
  })

  it('Should send the authenticated actor as the body of the create request', async () => {
    const request = journeyRequest(undefined, { knownJourneyIds: [] })
    await actWithSessionOrganisation(request, async () =>
      startJourney(request, recordingH())
    )

    expect(await jsonOf(fetchMocker.requests()[0])).toEqual({
      notification: { fulfilments: [] },
      actor: authenticatedActor
    })
  })

  it.each([
    [
      'amend',
      (request, h) => amendJourney(request, h, { journeyId: backendJourneyId }),
      `${notificationsUrl}/${backendJourneyId}/amend`
    ],
    [
      'cancel-amend',
      (request, h) => cancelAmendJourney(request, h, backendJourneyId),
      `${notificationsUrl}/${backendJourneyId}/cancel-amend`
    ],
    [
      'soft-delete',
      (request, h) => softDeleteJourney(request, h, backendJourneyId),
      `${notificationsUrl}/${backendJourneyId}/soft-delete`
    ]
  ])(
    'Should send the authenticated actor as the body of the %s request',
    async (_name, act, expectedUrl) => {
      const request = journeyRequest(backendJourneyId, {
        knownJourneyIds: [backendJourneyId]
      })
      await actWithSessionOrganisation(request, async () =>
        act(request, recordingH())
      )

      const lastRequest = fetchMocker.requests().at(-1)
      expect(lastRequest.url).toBe(expectedUrl)
      expect(await jsonOf(lastRequest)).toEqual(authenticatedActor)
    }
  )

  it('Should send the authenticated actor as the body of the copy request', async () => {
    fetchMocker.mockResponse(backendNotification())
    const request = journeyRequest(backendJourneyId, {
      knownJourneyIds: [backendJourneyId]
    })

    await actWithSessionOrganisation(request, async () =>
      copyJourney(request, recordingH(), backendJourneyId, 7)
    )

    const [, copyRequest] = fetchMocker.requests()
    expect(copyRequest.url).toBe(
      `${notificationsUrl}/${backendJourneyId}/copy?concurrencyToken=7`
    )
    expect(await jsonOf(copyRequest)).toEqual(authenticatedActor)
  })
})

describe('#replaceJourneyFulfilment', () => {
  beforeEach(() => {
    configureRecords(SET_ID, recordsReal)
    configureSession(SET_ID, sessionStub)
    fetchMocker.resetMocks()
  })

  it('Should send the concurrencyToken the first save returned on a second save in the same request', async () => {
    const first = assembleFulfilments({ countryOfOrigin: 'FR' })
    const second = assembleFulfilments({ countryOfOrigin: 'DE' })
    fetchMocker.mockResponses(
      [backendNotification(), { status: 200 }],
      [
        backendNotification({
          fulfilments: encodeEvaluatorFulfilments(first),
          concurrencyToken: 5
        }),
        { status: 200 }
      ],
      [
        backendNotification({
          fulfilments: encodeEvaluatorFulfilments(second),
          concurrencyToken: 6
        }),
        { status: 200 }
      ]
    )
    const request = journeyRequest(backendJourneyId, {
      knownJourneyIds: [backendJourneyId]
    })
    request.payload = { concurrencyToken: '4' }

    await actWithSessionOrganisation(request, async () => {
      await replaceJourneyFulfilment(request, backendJourneyId, first)
      await replaceJourneyFulfilment(request, backendJourneyId, second)
    })

    const puts = fetchMocker.requests().filter(({ method }) => method === 'PUT')
    const tokensSent = await Promise.all(
      puts.map(async (put) => (await jsonOf(put)).notification.concurrencyToken)
    )
    expect(tokensSent).toEqual([4, 5])
  })
})
