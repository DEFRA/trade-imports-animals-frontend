import { beforeAll, beforeEach, describe, expect, it } from 'vitest'

import {
  configureRecords,
  records,
  DELETED
} from '../../engine/persistence/records.js'
import { records as recordsStub } from '../../services/persistence/records/stub/index.js'
import { session as sessionStub } from '../../services/persistence/session/stub.js'
import {
  configureSession,
  knownJourneysCookie
} from '../../engine/persistence/session.js'
import { assembleFulfilments } from '../../bridge/assemble-fulfilments.js'
import { projectAnswers } from '../../bridge/fulfilments/index.js'
import {
  authenticatedActor,
  expectOneLogged,
  journeyRequest,
  pagePathFrom,
  stubH
} from '../../engine/test-support.js'
import { createRoutePath, startRoutePath } from '../paths.js'
import { CYA_SLUG, SURFACES, TRAIL_START, withTrail } from '../kit.js'
import { copy as sharedEn } from '../copy.en.js'

const COPY_AS_NEW_ACTION = 'Copy as new'
const CREATED_AT_ASCENDING_SORT = 'createdAt,asc'

const startDraft = () => records.create()

const startSubmitted = async () => {
  const journey = await records.create()
  await records.submit(journey.journeyId, undefined, journey.concurrencyToken)
  return records.load({ journeyId: journey.journeyId })
}

const listHarness = ({
  routes,
  setBase,
  setId,
  firstPageSlug,
  openingAnswerNames = []
}) => {
  const hubUrl = (journeyId) => `${setBase}/notifications/${journeyId}`
  const pageUrl = (journeyId, slug) => `${hubUrl(journeyId)}/${slug}`
  const handlerOf = (method, path) =>
    routes.find((route) => route.method === method && route.path === path)
      .handler
  const listGet = handlerOf('GET', '/')
  const renderList = async (overrides = {}) => {
    const request = journeyRequest(undefined, overrides)
    const h = stubH(request)
    await listGet(request, h)
    return h.captured.view.context
  }
  return {
    routes,
    setId,
    firstPageSlug,
    openingAnswerNames,
    hubUrl,
    pageUrl,
    renderList,
    createPost: handlerOf('POST', createRoutePath()),
    startGet: handlerOf('GET', startRoutePath())
  }
}

/**
 * Registers the cases every set's notification list holds, against the list
 * routes the set's dashboard controller exports. The set's context and its
 * stub records and session must already be configured.
 *
 * @param {{ routes: object[], setBase: string, setId: string, firstPageSlug: string, openingAnswerNames?: string[] }} set
 */
export const describeNotificationList = (set) => {
  beforeAll(() => {
    configureRecords(set.setId, recordsStub)
    configureSession(set.setId, sessionStub)
  })
  beforeEach(() => records.clear())
  const harness = listHarness(set)
  describeDraftAndSubmittedRows(harness)
  describeAmendingRow(harness)
  describeJourneysListed(harness)
  describeListQuerying(harness)
  describeListSearching(harness)
  describeRowActionsAndBanner(harness)
  describeSurfaceAndRoutes(harness)
  describeStartingNotifications(harness)
}

const describeDraftAndSubmittedRows = ({ renderList, hubUrl, pageUrl }) => {
  describe('the draft and submitted notification rows', () => {
    it('Should show the empty state when the session knows no journeys', async () => {
      const context = await renderList()

      expect(context.notificationRows).toEqual([])
    })

    it('Should list a draft row with a Draft tag, its created date and Resume, Copy and Delete actions', async () => {
      const draft = await startDraft()

      const context = await renderList({ knownJourneyIds: [draft.journeyId] })

      const [row] = context.notificationRows
      expect(row.reference).toBe(draft.journeyId)
      expect(row.status).toEqual({ text: 'Draft', classes: 'govuk-tag--blue' })
      expect(row.created).toEqual(expect.any(String))
      expect(row.submitted).toBe('')
      expect(row.actions.map((action) => action.text)).toEqual([
        'Resume',
        COPY_AS_NEW_ACTION,
        'Delete'
      ])
      expect(row.actions[0].href).toBe(hubUrl(draft.journeyId))
      expect(row.actions[1]).toMatchObject({
        postAction: pageUrl(draft.journeyId, 'copy'),
        copyOrigin: 'dashboard',
        concurrencyToken: expect.anything()
      })
      expect(row.actions[2].href).toBe(pageUrl(draft.journeyId, 'delete'))
    })

    it('Should list a submitted row with a Submitted tag, its dates and View and Amend actions', async () => {
      const submitted = await startSubmitted()

      const context = await renderList({
        knownJourneyIds: [submitted.journeyId]
      })

      const [row] = context.notificationRows
      expect(row.status).toEqual({
        text: 'Submitted',
        classes: 'govuk-tag--green'
      })
      expect(row.submitted).toMatch(/^\d{1,2} \w{3} \d{4}$/)
      expect(row.actions.map((action) => action.text)).toEqual([
        'View',
        'Amend',
        COPY_AS_NEW_ACTION,
        'Delete'
      ])
      expect(row.actions[0].href).toBe(
        pagePathFrom('dashboard', submitted.journeyId, CYA_SLUG)
      )
      expect(row.actions[1].href).toBe(pageUrl(submitted.journeyId, 'amend'))
    })
  })
}

const describeAmendingRow = ({ renderList, pageUrl }) => {
  describe('the amending notification row', () => {
    it('Should list an amending journey with a yellow Amend tag and Resume and Cancel amendment actions', async () => {
      const submitted = await startSubmitted()
      await records.amend(submitted.journeyId)

      const context = await renderList({
        knownJourneyIds: [submitted.journeyId]
      })

      const [row] = context.notificationRows
      expect(row.status).toEqual({
        text: 'Amend',
        classes: 'govuk-tag--yellow'
      })
      expect(row.actions.map((action) => action.text)).toEqual([
        'Resume',
        COPY_AS_NEW_ACTION,
        'Cancel amendment',
        'Delete'
      ])
      expect(row.actions[2].href).toBe(
        pageUrl(submitted.journeyId, 'cancel-amend')
      )
    })
  })
}

const describeJourneysListed = ({ renderList }) => {
  describe('the journeys listed', () => {
    it('Should keep deleted journeys absent from the list', async () => {
      const deleted = await records.create()
      await records.softDelete(deleted.journeyId)

      const context = await renderList({ knownJourneyIds: [deleted.journeyId] })

      expect(context.notificationRows).toEqual([])
      expect(
        (await records.load({ journeyId: deleted.journeyId })).status
      ).toBe(DELETED)
    })

    it('Should list only session-known journeys, never the wider store', async () => {
      const known = await startDraft()
      await startDraft()

      const context = await renderList({ knownJourneyIds: [known.journeyId] })

      expect(context.notificationRows.map((row) => row.reference)).toEqual([
        known.journeyId
      ])
    })
  })
}

const describeListQuerying = ({ renderList }) => {
  describe('the notification list, paged and sorted', () => {
    it('Should default invalid page and sort query values', async () => {
      const draft = await startDraft()

      const context = await renderList({
        knownJourneyIds: [draft.journeyId],
        query: { page: '-4', sort: 'reference,sideways' }
      })

      expect(context).toMatchObject({
        currentPage: 1,
        sort: 'arrivalDate,desc',
        resultsLabel: 'Showing 1 Result'
      })
    })

    it('Should offer the four sort options with their labels', async () => {
      const context = await renderList()

      expect(context.sortOptions.map((option) => option.text)).toEqual([
        'Arrival (newest to oldest)',
        'Arrival (oldest to newest)',
        'Date created (newest to oldest)',
        'Date created (oldest to newest)'
      ])
    })

    it('Should build result ranges and previous and next links while preserving sort', async () => {
      const journeys = await Promise.all(
        Array.from({ length: 21 }, () => startDraft())
      )
      const known = {
        knownJourneyIds: journeys.map((journey) => journey.journeyId)
      }

      const firstPage = await renderList({
        ...known,
        query: { sort: CREATED_AT_ASCENDING_SORT }
      })
      const secondPage = await renderList({
        ...known,
        query: { page: '2', sort: CREATED_AT_ASCENDING_SORT }
      })

      expect(firstPage).toMatchObject({
        resultsLabel: 'Showing 1 to 20 of 21 Results',
        pagination: {
          next: { href: `${firstPage.listAction}?page=2&sort=createdAt%2Casc` }
        }
      })
      expect(secondPage).toMatchObject({
        currentPage: 2,
        resultsLabel: 'Showing 21 of 21 Results',
        pagination: {
          previous: {
            href: `${secondPage.listAction}?sort=createdAt%2Casc`
          }
        }
      })
    })
  })
}

const describeListSearching = ({ renderList }) => {
  describe('the notification list, searched', () => {
    it('Should trim an exact reference search and preserve its sort', async () => {
      const first = await startDraft()
      const second = await startDraft()

      const context = await renderList({
        knownJourneyIds: [first.journeyId, second.journeyId],
        query: {
          sort: CREATED_AT_ASCENDING_SORT,
          referenceNumber: `  ${second.journeyId}  `
        }
      })

      expect(context).toMatchObject({
        referenceNumber: second.journeyId,
        resultsLabel: 'Showing 1 Result',
        listQuerySuffix: `?sort=createdAt%2Casc&referenceNumber=${second.journeyId}`
      })
      expect(context.notificationRows.map((row) => row.reference)).toEqual([
        second.journeyId
      ])
    })

    it('Should say no notifications were found when a reference has no match', async () => {
      const draft = await startDraft()

      const context = await renderList({
        knownJourneyIds: [draft.journeyId],
        query: { referenceNumber: 'GBN-AG-26-ZZZZZZ' }
      })

      expect(context).toMatchObject({
        notificationRows: [],
        resultsLabel: 'No notifications found',
        pagination: null
      })
    })
  })
}

const describeRowActionsAndBanner = ({ renderList }) => {
  describe('the row actions and banner', () => {
    it('Should carry each row source concurrencyToken onto its copy action', async () => {
      const first = await startDraft()
      const second = await startDraft()

      const context = await renderList({
        knownJourneyIds: [first.journeyId, second.journeyId]
      })

      context.notificationRows.forEach((row) => {
        const copyAction = row.actions.find(
          (action) => action.text === COPY_AS_NEW_ACTION
        )
        expect(copyAction.concurrencyToken).toBeDefined()
      })
    })

    it('Should show the delete success banner only after a delete redirect', async () => {
      const ordinary = await renderList()
      const deleted = await renderList({ query: { deleted: '1' } })

      expect(ordinary.successBanner).toBeNull()
      expect(deleted.successBanner).toEqual({
        titleText: sharedEn.notificationActions.delete.successTitle,
        text: sharedEn.notificationActions.delete.successBody
      })
    })
  })
}

const describeSurfaceAndRoutes = ({ renderList, routes }) => {
  describe('the surface and routes', () => {
    it('Should render the list as a display surface', async () => {
      const context = await renderList()

      expect(context.contentColumnClass).toBe(SURFACES.display)
    })

    it('Should expose no resume or view indirection routes', () => {
      expect(routes.some((route) => route.path.endsWith('/resume'))).toBe(false)
      expect(routes.some((route) => route.path.endsWith('/view'))).toBe(false)
    })
  })
}

const describeStartingNotifications = ({
  createPost,
  startGet,
  setId,
  firstPageSlug,
  pageUrl,
  openingAnswerNames
}) => {
  describe.each([
    ['create POST', () => createPost, TRAIL_START.dashboard],
    ['start entry', () => startGet, TRAIL_START.ins]
  ])('starting a notification through the %s', (_name, handler, startPlace) => {
    it('Should start a new journey, keep the old one listed and untouched, and open the first page carrying where it was started', async () => {
      const oldDraft = await startDraft()
      await records.replaceFulfilment(
        oldDraft.journeyId,
        assembleFulfilments({ countryOfOrigin: 'FR' })
      )
      const request = journeyRequest(undefined, {
        knownJourneyIds: [oldDraft.journeyId]
      })
      const h = stubH(request)

      const response = await handler()(request, h)

      const newJourneyId = h.cookies[knownJourneysCookie()].at(-1)
      expect(newJourneyId).not.toBe(oldDraft.journeyId)
      expect(h.cookies[knownJourneysCookie()]).toEqual([
        oldDraft.journeyId,
        newJourneyId
      ])
      expect(response.redirect).toBe(
        withTrail(pageUrl(newJourneyId, firstPageSlug), [startPlace])
      )
      expect(
        projectAnswers(
          (await records.load({ journeyId: oldDraft.journeyId })).fulfilment
        )
      ).toEqual({ countryOfOrigin: 'FR' })
    })

    it('Should log the new notification with its set, organisation and start place once', async () => {
      const request = journeyRequest()
      const h = stubH(request)

      await handler()(request, h)

      const newJourneyId = h.cookies[knownJourneysCookie()].at(-1)
      expectOneLogged(request.logger, {
        level: 'info',
        fields: {
          setId,
          journeyId: newJourneyId,
          startPlace,
          organisationId: authenticatedActor.organisationId,
          openingAnswerNames
        },
        message: 'New notification opened'
      })
    })
  })

  it('Should forbid caching the start response', async () => {
    const request = journeyRequest()
    const h = stubH(request)

    const response = await startGet(request, h)

    expect(response.headers).toEqual({ 'cache-control': 'no-store' })
  })
}
