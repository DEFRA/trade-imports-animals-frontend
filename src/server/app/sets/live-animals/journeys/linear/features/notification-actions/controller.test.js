import { REVIEW_SLUG } from '../check-answers/page.js'
import { SET_ID } from '../../../../set.js'
import { describe, expect, it } from 'vitest'

import {
  dashboardPath,
  hubPath,
  pagePath
} from '../../../../../../shared/paths.js'
import { records } from '../../../../../../engine/persistence/records.js'
import { knownJourneysCookie } from '../../../../../../engine/persistence/session.js'
import { store } from '../../../../../../engine/store.js'
import {
  actWithSessionOrganisation,
  backendJourneyId,
  backendNotification,
  expectOneLogged,
  journeyLineLogged,
  fetchMock,
  getHandlerOf,
  journeyRequest,
  stubH,
  useBackendRecords,
  useStubbedJourney
} from '../../../../../../engine/test-support.js'
import { completeNotificationImportedFor } from '../../../../test-support.js'
import { dispatchPages } from '../index.js'
import * as hub from '../hub/controller.js'
import { copy as hubCopy } from '../hub/copy/copy.en.js'
import { routes } from './controller.js'

const copyPost = routes[0].handler

const DASHBOARD_TEMPLATE =
  'live-animals/journeys/linear/features/dashboard/template'

const copyWithOrganisation = (request, h) =>
  actWithSessionOrganisation(request, () => copyPost(request, h))

const copyPayload = { concurrencyToken: '0', copyOrigin: 'dashboard' }

const copyPayloadFromNotificationView = {
  ...copyPayload,
  copyOrigin: 'notification-view'
}

const emptyNotificationList = JSON.stringify({
  page: 1,
  size: 20,
  totalElements: 0,
  totalPages: 0,
  content: []
})

const defaultCopyBackendBody = (request) =>
  request.url.endsWith('/fulfilments')
    ? backendNotification({
        status: 'SUBMITTED',
        submittedAt: '2026-07-23T10:00:00Z',
        category: SET_ID
      })
    : emptyNotificationList

const backendAnsweringCopyWith = (copyResponse) =>
  fetchMock.mockResponse(async (request) => {
    if (request.url.includes('/copy')) {
      return copyResponse(request)
    }
    return { body: defaultCopyBackendBody(request) }
  })

const expectCopyRefusedAsStaleLogged = (request, copyOrigin) =>
  expectOneLogged(
    request.logger,
    journeyLineLogged({
      level: 'info',
      message: 'Copy refused as stale',
      journeyId: backendJourneyId,
      reason: 'stale-concurrency-token',
      setId: SET_ID,
      copyOrigin,
      postedConcurrencyToken: 0
    })
  )

const importReasonTaskStatusOf = async (journeyId) => {
  const request = journeyRequest(journeyId)
  const { context } = await actWithSessionOrganisation(request, () =>
    getHandlerOf(hub)(request, stubH(request))
  )
  const importReasonTask = context.groups
    .flatMap(({ items }) => items)
    .find(({ title }) => title.text === hubCopy.rows.importReason.title)
  return importReasonTask.status.tag.text
}

const createNotificationImportedFor = async (reasonForImport) => {
  const { journeyId } = await store.create()
  return store.seedAnswers(
    journeyId,
    completeNotificationImportedFor(reasonForImport)
  )
}

const copyNotification = async ({ journeyId, concurrencyToken }) => {
  const h = stubH()
  const request = journeyRequest(journeyId, {
    payload: { ...copyPayload, concurrencyToken: String(concurrencyToken) },
    knownJourneyIds: []
  })
  await copyWithOrganisation(request, h)
  const [copiedJourneyId] = h.cookies[knownJourneysCookie()]
  return store.get(copiedJourneyId)
}

describe('copy notification action', () => {
  describe('against the stub store', () => {
    useStubbedJourney(SET_ID, dispatchPages)

    it('Should copy into a known new draft and redirect to its journey-scoped hub', async () => {
      const source = await records.create()

      const response = await copyPost(
        journeyRequest(source.journeyId, { payload: copyPayload }),
        stubH()
      )

      expect(response.redirect).toMatch(/\/notifications\/[^/]+$/)
      const copiedJourneyId = response.redirect.split('/').at(-1)
      expect(response.redirect).toBe(hubPath(copiedJourneyId))
      expect(copiedJourneyId).not.toBe(source.journeyId)
      expect(await records.load({ journeyId: copiedJourneyId })).toMatchObject({
        status: 'draft'
      })
    })

    it('Should copy a submitted notification into a new draft at its hub, register the copy and leave the source submitted', async () => {
      const source = await records.create()
      const submitted = await records.submit(
        source.journeyId,
        undefined,
        source.concurrencyToken
      )
      const h = stubH()

      const response = await copyPost(
        journeyRequest(source.journeyId, {
          payload: {
            ...copyPayload,
            concurrencyToken: String(submitted.concurrencyToken)
          },
          knownJourneyIds: []
        }),
        h
      )

      const [copiedJourneyId] = h.cookies[knownJourneysCookie()]
      expect(response.redirect).toBe(hubPath(copiedJourneyId))
      expect(copiedJourneyId).not.toBe(source.journeyId)
      expect(await records.load({ journeyId: copiedJourneyId })).toMatchObject({
        status: 'draft'
      })
      expect(await records.load({ journeyId: source.journeyId })).toMatchObject(
        { status: 'submitted' }
      )
    })

    it('Should redirect to the page the copy was started from and register nothing, when the store refuses a token the notification has moved past', async () => {
      const source = await records.create()
      await records.replaceFulfilment(source.journeyId, {})
      const h = stubH()

      const response = await copyPost(
        journeyRequest(source.journeyId, {
          payload: copyPayloadFromNotificationView,
          knownJourneyIds: [source.journeyId]
        }),
        h
      )

      expect(response.redirect).toBe(
        `${pagePath(source.journeyId, REVIEW_SLUG)}?staleAction=1`
      )
      expect(h.cookies).toEqual({})
      expect(await records.load({ journeyId: source.journeyId })).toMatchObject(
        { status: 'draft', fulfilment: {} }
      )
    })

    it('Should redirect a source the store does not hold to the dashboard and register no copy', async () => {
      const unknownJourneyId = 'GBN-AG-26-UNKNOWN'
      const h = stubH()

      const response = await copyPost(
        journeyRequest(unknownJourneyId, {
          payload: copyPayload,
          knownJourneyIds: []
        }),
        h
      )

      expect(response.redirect).toBe(dashboardPath())
      expect(await records.has(unknownJourneyId)).toBe(false)
      expect(h.cookies).toEqual({})
    })

    describe.each([
      'transit',
      'transhipmentOrOnwardTravel',
      'temporaryAdmissionHorses'
    ])('of a complete notification imported for %s', (reasonForImport) => {
      it("Should show the copy's main import reason task as To do, where the source's is Complete", async () => {
        const source = await createNotificationImportedFor(reasonForImport)
        expect(await importReasonTaskStatusOf(source.journeyId)).toBe(
          hubCopy.statuses.complete
        )

        const copied = await copyNotification(source)

        expect(await importReasonTaskStatusOf(copied.journeyId)).toBe(
          hubCopy.statuses.toDo
        )
      })

      it("Should keep the source's main reason for import on the copy, with no destination country, port of exit or exit date", async () => {
        const source = await createNotificationImportedFor(reasonForImport)
        expect(await importReasonTaskStatusOf(source.journeyId)).toBe(
          hubCopy.statuses.complete
        )

        const { answers } = await copyNotification(source)

        expect(answers.reasonForImport).toBe(reasonForImport)
        const answeredNames = Object.keys(answers)
        expect(answeredNames).not.toContain('destinationCountry')
        expect(answeredNames).not.toContain('portOfExit')
        expect(answeredNames).not.toContain('exitDate')
      })
    })
  })

  describe('against the backend', () => {
    useBackendRecords(SET_ID)

    it('Should re-render the dashboard at 500 after a recoverable backend failure', async () => {
      backendAnsweringCopyWith(() => ({
        body: 'Unavailable',
        status: 503,
        statusText: 'Service Unavailable'
      }))

      const request = journeyRequest(backendJourneyId, { payload: copyPayload })
      const response = await copyWithOrganisation(request, stubH())

      expect(response.statusCode).toBe(500)
      expect(response.view).toBe(DASHBOARD_TEMPLATE)
      expect(response.context.recoverableError).toBe(true)
    })

    it('Should re-render the source notification view at 500, under the source reference, when a copy started from the notification view fails to keep its answers', async () => {
      fetchMock.mockResponse(async (request) => {
        if (request.url.includes('/copy')) {
          return {
            body: JSON.stringify({
              referenceNumber: 'GBN-AG-26-COPY999',
              fulfilments: [],
              status: 'DRAFT',
              created: '2026-07-23T10:05:00Z',
              concurrencyToken: 0
            })
          }
        }
        if (request.method === 'PUT') {
          return {
            body: 'Unavailable',
            status: 503,
            statusText: 'Service Unavailable'
          }
        }
        if (request.url.includes('/soft-delete')) {
          return {
            body: backendNotification({ status: 'DELETED', category: SET_ID })
          }
        }
        return { body: defaultCopyBackendBody(request) }
      })

      const request = journeyRequest(backendJourneyId, {
        payload: copyPayloadFromNotificationView
      })
      const response = await copyWithOrganisation(request, stubH())

      expect(response.statusCode).toBe(500)
      expect(response.view).toBe(
        'live-animals/journeys/linear/features/check-answers/template'
      )
      expect(response.context.recoverableError).toBe(true)
      expect(response.context.viewHeader.reference).toBe(backendJourneyId)
    })

    it('Should redirect to the notification view with ?staleAction=1 on 409 STALE_CONCURRENCY_TOKEN from a copy started there', async () => {
      backendAnsweringCopyWith(() => ({
        body: JSON.stringify({ code: 'STALE_CONCURRENCY_TOKEN' }),
        status: 409
      }))

      const request = journeyRequest(backendJourneyId, {
        payload: copyPayloadFromNotificationView
      })

      const response = await copyWithOrganisation(request, stubH())

      expect(response.redirect).toBe(
        `${pagePath(backendJourneyId, REVIEW_SLUG)}?staleAction=1`
      )
      expectCopyRefusedAsStaleLogged(request, 'notification-view')
    })

    it('Should redirect to the notification list with ?staleAction=1 on 409 STALE_CONCURRENCY_TOKEN from a copy started there', async () => {
      backendAnsweringCopyWith(() => ({
        body: JSON.stringify({ code: 'STALE_CONCURRENCY_TOKEN' }),
        status: 409
      }))

      const request = journeyRequest(backendJourneyId, {
        payload: copyPayload
      })

      const response = await copyWithOrganisation(request, stubH())

      expect(response.redirect).toBe(`${dashboardPath()}?staleAction=1`)
      expectCopyRefusedAsStaleLogged(request, 'dashboard')
    })

    it('Should propagate a network failure that is not a backend response', async () => {
      backendAnsweringCopyWith(() => {
        throw new TypeError('network down')
      })

      const request = journeyRequest(backendJourneyId, { payload: copyPayload })
      await expect(copyWithOrganisation(request, stubH())).rejects.toThrow(
        'network down'
      )
    })
  })
})

describe('copy notification action with a blank posted concurrency token', () => {
  useBackendRecords(SET_ID)

  it('Should not send a blank posted concurrency token on copy as 0', async () => {
    const tokensSent = []
    backendAnsweringCopyWith((copyRequest) => {
      tokensSent.push(
        new URL(copyRequest.url).searchParams.get('concurrencyToken')
      )
      return {
        body: JSON.stringify({ code: 'STALE_CONCURRENCY_TOKEN' }),
        status: 409
      }
    })

    const request = journeyRequest(backendJourneyId, {
      payload: { ...copyPayload, concurrencyToken: '' }
    })
    await copyWithOrganisation(request, stubH())

    expect(tokensSent).toEqual(['undefined'])
  })
})
