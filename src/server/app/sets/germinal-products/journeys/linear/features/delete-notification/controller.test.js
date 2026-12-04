import { useGerminalProductsSet } from '../../../../test-support.js'
import { SET_ID } from '../../../../set.js'
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest'

import { dashboardPath, pagePath } from '../../../../../../shared/paths.js'
import { buildDispatch } from '../../../../../../flow/dispatch.js'
import {
  configureRecords,
  DELETED,
  records
} from '../../../../../../engine/persistence/records.js'
import {
  configureSession,
  knownJourneysCookie
} from '../../../../../../engine/persistence/session.js'
import {
  actWithSessionOrganisation,
  expectOneLogged,
  journeyRequest,
  stubH
} from '../../../../../../engine/test-support.js'
import { records as recordsStub } from '../../../../../../services/persistence/records/stub/index.js'
import { records as realRecords } from '../../../../../../services/persistence/records/real/index.js'
import { session as sessionStub } from '../../../../../../services/persistence/session/stub.js'
import { reviewHref } from '../../../../../../shared/review-page/review-href.js'
import { dispatchPages } from '../index.js'
import { DELETE_REFUSAL, routes } from './controller.js'

const DELETE_TEMPLATE =
  'germinal-products/journeys/linear/features/delete-notification/template'

const NOT_APPLICABLE = 'Not applicable'
const DELETE_REFUSED_MESSAGE = 'Delete refused'

const get = routes.find((route) => route.method === 'GET').handler
const post = routes.find((route) => route.method === 'POST').handler

useGerminalProductsSet()

describe('delete notification routes', () => {
  beforeAll(() => {
    configureSession(SET_ID, sessionStub)
    buildDispatch(SET_ID, dispatchPages)
  })

  beforeEach(() => {
    configureRecords(SET_ID, recordsStub)
    records.clear()
  })

  afterEach(() => {
    configureRecords(SET_ID, recordsStub)
    vi.unstubAllGlobals()
  })

  it('Should render the summary rows, the sentence, the warning and the link back to the notification view, with no journey strip', async () => {
    const journey = await records.create()

    const response = await get(journeyRequest(journey.journeyId), stubH())

    expect(response.view).toBe(DELETE_TEMPLATE)
    expect(response.context).toMatchObject({
      heading: 'Delete this notification?',
      deleteAction: pagePath(journey.journeyId, 'delete'),
      viewHref: reviewHref(journey.journeyId),
      journeyStrip: null
    })
    expect(response.context.backLink).toBe(reviewHref(journey.journeyId))
    expect(response.context.copy.question).toBe(
      'Confirm that you want to delete this notification.'
    )
    expect(response.context.copy.warning).toBe('This action cannot be undone.')
    expect(response.context.copy.confirmButton).toBe('Yes, delete')
    expect(response.context.copy.noLink).toBe('No, cancel')
    expect(response.context.summaryRows).toEqual([
      {
        key: { text: 'Reference number' },
        value: { text: journey.journeyId }
      },
      { key: { text: 'Commodity' }, value: { text: NOT_APPLICABLE } },
      { key: { text: 'Number' }, value: { text: NOT_APPLICABLE } },
      { key: { text: 'Origin' }, value: { text: NOT_APPLICABLE } }
    ])
  })

  it('Should soft-delete and redirect to the dashboard success banner', async () => {
    const journey = await records.create()

    const response = await post(journeyRequest(journey.journeyId), stubH())

    expect(response).toEqual({ redirect: `${dashboardPath()}?deleted=1` })
    expect((await records.load({ journeyId: journey.journeyId })).status).toBe(
      DELETED
    )
    expect(
      (await records.list({ journeyIds: [journey.journeyId] })).rows
    ).toEqual([])
  })

  it('Should handle an already-deleted journey without another transition', async () => {
    const journey = await records.create()
    await records.softDelete(journey.journeyId)

    expect(await get(journeyRequest(journey.journeyId), stubH())).toEqual({
      redirect: dashboardPath()
    })
    expect(await post(journeyRequest(journey.journeyId), stubH())).toEqual({
      redirect: dashboardPath()
    })
  })

  it('Should log the refusal once with the journey id, its status and the reason, on both the question and the confirming post', async () => {
    const journey = await records.create()
    await records.softDelete(journey.journeyId)
    const getRequest = journeyRequest(journey.journeyId)
    const postRequest = journeyRequest(journey.journeyId)

    await get(getRequest, stubH())
    await post(postRequest, stubH())

    expectOneLogged(getRequest.logger, {
      level: 'info',
      fields: {
        setId: SET_ID,
        journeyId: journey.journeyId,
        status: DELETED,
        refusal: DELETE_REFUSAL.notDeletable
      },
      message: DELETE_REFUSED_MESSAGE
    })
    expectOneLogged(postRequest.logger, {
      level: 'info',
      fields: {
        setId: SET_ID,
        journeyId: journey.journeyId,
        status: DELETED,
        refusal: DELETE_REFUSAL.notDeletable
      },
      message: DELETE_REFUSED_MESSAGE
    })
  })

  it('Should open the notification list without the deleted banner and log the refusal once when no journey is found to delete', async () => {
    const journey = await records.create()
    configureRecords(SET_ID, {
      ...recordsStub,
      softDelete: async () => undefined
    })
    const request = journeyRequest(journey.journeyId)

    const response = await post(request, stubH())

    expect(response).toEqual({ redirect: dashboardPath() })
    expectOneLogged(request.logger, {
      level: 'info',
      fields: {
        setId: SET_ID,
        journeyId: journey.journeyId,
        refusal: DELETE_REFUSAL.journeyNotFound
      },
      message: DELETE_REFUSED_MESSAGE
    })
  })

  it('Should ask the question for a notification the trader reached from the dashboard without opening it in this session', async () => {
    const journey = await records.create()
    const request = journeyRequest(journey.journeyId, {
      state: { [knownJourneysCookie()]: [] }
    })

    const response = await get(request, stubH())

    expect(response.view).toBe(DELETE_TEMPLATE)
    expect(response.context).toMatchObject({
      heading: 'Delete this notification?'
    })
  })

  it('Should re-render confirmation at 500 with the summary still shown after a backend failure', async () => {
    configureRecords(SET_ID, {
      ...recordsStub,
      softDelete: realRecords.softDelete
    })
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 503,
        statusText: 'Service Unavailable'
      }))
    )
    const journey = await records.create()

    const request = journeyRequest(journey.journeyId)
    const response = await actWithSessionOrganisation(request, () =>
      post(request, stubH())
    )

    expect(response.statusCode).toBe(500)
    expect(response.context.recoverableError).toBe(true)
    expect(response.view).toBe(DELETE_TEMPLATE)
    expect(response.context.summaryRows).toHaveLength(4)
  })
})
