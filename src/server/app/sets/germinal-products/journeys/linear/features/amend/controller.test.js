import { REVIEW_SLUG } from '../check-answers/page.js'
import { useGerminalProductsSet } from '../../../../test-support.js'
import { SET_ID } from '../../../../set.js'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { dashboardPath, pagePath } from '../../../../../../shared/paths.js'
import {
  AMEND,
  configureRecords,
  DELETED,
  DRAFT,
  records,
  SUBMITTED
} from '../../../../../../engine/persistence/records.js'
import {
  actWithSessionOrganisation,
  authenticatedCredentials,
  journeyLineLogged,
  expectOneLogged,
  journeyRequest,
  stubH,
  useStubbedJourney
} from '../../../../../../engine/test-support.js'
import { records as recordsStub } from '../../../../../../services/persistence/records/stub/index.js'
import { records as realRecords } from '../../../../../../services/persistence/records/real/index.js'

import { dispatchPages } from '../index.js'
import { AMEND_REFUSAL, routes } from './controller.js'

const get = routes.find((route) => route.method === 'GET').handler
const post = routes.find((route) => route.method === 'POST').handler

const submittedJourney = async () => {
  const journey = await records.create()
  await records.submit(journey.journeyId, undefined, journey.concurrencyToken)
  return journey.journeyId
}

useGerminalProductsSet()

describe('amend routes', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  afterEach(() => {
    configureRecords(SET_ID, recordsStub)
    vi.unstubAllGlobals()
  })

  it('Should render the question as title and heading, with the go-back and Back links targeting the notification view, and leave the notification Submitted', async () => {
    const journeyId = await submittedJourney()

    const response = await get(journeyRequest(journeyId), stubH())

    expect(response.view).toBe(
      'germinal-products/journeys/linear/features/amend/template'
    )
    expect(response.context).toMatchObject({
      pageTitle: 'Amend this notification?',
      heading: 'Amend this notification?',
      backLink: pagePath(journeyId, REVIEW_SLUG),
      confirmAction: pagePath(journeyId, 'amend'),
      goBackHref: pagePath(journeyId, REVIEW_SLUG)
    })
    expect(response.context.copy.question).toBe(
      'Confirm that you want to amend this notification.'
    )
    expect((await records.load({ journeyId })).status).toBe(SUBMITTED)
  })

  it('Should start the amendment and redirect to the notification review carrying the dashboard trail', async () => {
    const journeyId = await submittedJourney()

    const response = await post(journeyRequest(journeyId), stubH())

    expect(response).toEqual({
      redirect: `${pagePath(journeyId, REVIEW_SLUG)}?from=dashboard`
    })
    expect((await records.load({ journeyId })).status).toBe(AMEND)
  })

  it('Should log the amendment started exactly once, with the journey id as event.reference and the set and organisation ids in the message', async () => {
    const journeyId = await submittedJourney()
    const request = journeyRequest(journeyId)

    await post(request, stubH())

    expectOneLogged(
      request.logger,
      journeyLineLogged({
        level: 'info',
        message: 'Amendment started',
        setId: SET_ID,
        journeyId,
        organisationId: authenticatedCredentials.organisationId
      })
    )
  })

  it('Should change nothing and open the notification list for a reference no record exists for', async () => {
    const unknown = 'GBN-AG-26-UNKNOWN'

    expect(await get(journeyRequest(unknown), stubH())).toEqual({
      redirect: dashboardPath()
    })
    expect(await post(journeyRequest(unknown), stubH())).toEqual({
      redirect: dashboardPath()
    })
  })

  it('Should change nothing and open the notification list for a deleted notification', async () => {
    const journey = await records.create()
    await records.softDelete(journey.journeyId)

    expect(await get(journeyRequest(journey.journeyId), stubH())).toEqual({
      redirect: dashboardPath()
    })
    expect(await post(journeyRequest(journey.journeyId), stubH())).toEqual({
      redirect: dashboardPath()
    })
    expect((await records.load({ journeyId: journey.journeyId })).status).toBe(
      DELETED
    )
  })

  it('Should change nothing and open the notification list for a draft', async () => {
    const journey = await records.create()

    expect(await get(journeyRequest(journey.journeyId), stubH())).toEqual({
      redirect: dashboardPath()
    })
    expect(await post(journeyRequest(journey.journeyId), stubH())).toEqual({
      redirect: dashboardPath()
    })
    expect((await records.load({ journeyId: journey.journeyId })).status).toBe(
      DRAFT
    )
  })

  it('Should change nothing and open the notification list for a notification already being amended', async () => {
    const journeyId = await submittedJourney()
    await records.amend(journeyId)

    expect(await get(journeyRequest(journeyId), stubH())).toEqual({
      redirect: dashboardPath()
    })
    expect(await post(journeyRequest(journeyId), stubH())).toEqual({
      redirect: dashboardPath()
    })
    expect((await records.load({ journeyId })).status).toBe(AMEND)
  })

  it('Should open the notification list and log the refusal once with the journey id and reason as the event and the set in the message when the write starts no amendment', async () => {
    const journeyId = await submittedJourney()
    configureRecords(SET_ID, { ...recordsStub, amend: async () => undefined })
    const request = journeyRequest(journeyId)

    const response = await post(request, stubH())

    expect(response).toEqual({ redirect: dashboardPath() })
    expectOneLogged(
      request.logger,
      journeyLineLogged({
        level: 'info',
        message: 'Amend refused',
        journeyId,
        reason: AMEND_REFUSAL.notStarted,
        setId: SET_ID
      })
    )
  })

  const postAmendWithBackendFailure = async (status, statusText) => {
    configureRecords(SET_ID, {
      ...recordsStub,
      amend: realRecords.amend
    })
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status, statusText }))
    )
    const journeyId = await submittedJourney()

    const request = journeyRequest(journeyId)
    return actWithSessionOrganisation(request, () => post(request, stubH()))
  }

  it('Should re-render the confirmation at 500 with the recoverable-save banner when the backend refuses the write for a notification that stopped being amendable between the eligibility check and the write', async () => {
    const response = await postAmendWithBackendFailure(409, 'Conflict')

    expect(response.statusCode).toBe(500)
    expect(response.context.recoverableError).toBe(true)
  })

  it('Should re-render the confirmation at 500 with the recoverable-save banner after a backend failure', async () => {
    const response = await postAmendWithBackendFailure(
      503,
      'Service Unavailable'
    )

    expect(response.statusCode).toBe(500)
    expect(response.context.recoverableError).toBe(true)
    expect(response.view).toBe(
      'germinal-products/journeys/linear/features/amend/template'
    )
  })
})
