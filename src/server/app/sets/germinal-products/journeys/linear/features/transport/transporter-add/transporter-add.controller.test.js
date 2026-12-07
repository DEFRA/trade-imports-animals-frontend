import { REVIEW_SLUG } from '../../check-answers/page.js'
import { describe, expect, it } from 'vitest'

import { useGerminalProductsSet } from '../../../../../test-support.js'
import { SET_ID } from '../../../../../set.js'
import {
  driveHandler,
  expectNoRefusalLogged,
  expectOneRefusalLogged,
  reviewChangeLinkQuery,
  useStubbedJourney
} from '../../../../../../../engine/test-support.js'
import { flowOnlyAnswersCookie } from '../../../../../../../engine/persistence/session.js'
import { TRANSPORTER_TYPE_CHOSEN } from '../transporter-add-session.js'
import {
  COMMERCIAL,
  PRIVATE
} from '../../../../../../../services/transporters/index.js'
import { HTTP_STATUS_BAD_REQUEST } from '../../../../../../../lib/http-status.js'
import { pagePath } from '../../../../../../../shared/paths.js'
import { withTrail } from '../../../../../../../shared/kit.js'
import { dispatchPages } from '../../index.js'
import {
  commercialTransporterDetailsPage,
  privateTransporterDetailsPage,
  transportersPage
} from '../page.js'
import { copy } from '../copy/copy.en.js'

import * as transporterAdd from './transporter-add.controller.js'

const handlerFor = (method) =>
  transporterAdd.routes.find((route) => route.method === method).handler

const getHandler = handlerFor('GET')
const postHandler = handlerFor('POST')

const chosenTypeOf = (result) =>
  result.cookies[flowOnlyAnswersCookie()]?.[result.journeyId]?.[
    TRANSPORTER_TYPE_CHOSEN
  ]

const expectRefusedWithTypeRequired = (result) => {
  expect(result.view.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
  expect(result.view.context.errors).toEqual({
    transporterType: copy.transporterAdd.errors.transporterTypeRequired
  })
  expect(result.view.context.errorSummary.errorList).toEqual([
    {
      text: copy.transporterAdd.errors.transporterTypeRequired,
      href: '#transporterType'
    }
  ])
}

useGerminalProductsSet()

describe('germinal /transporters/add', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should point Back at the transporter list', async () => {
    const result = await driveHandler(getHandler)

    expect(result.view.context.backLink).toBe(
      pagePath(result.journeyId, transportersPage.slug)
    )
  })

  it('Should carry the trail on Back when the trader came to the list from another page', async () => {
    const result = await driveHandler(getHandler, {
      startingFrom: [{ query: reviewChangeLinkQuery() }]
    })

    expect(result.view.context.backLink).toBe(
      withTrail(pagePath(result.journeyId, transportersPage.slug), [
        REVIEW_SLUG
      ])
    )
  })

  it('Should leave the type unanswered when none has been chosen on the notification', async () => {
    const result = await driveHandler(getHandler)

    expect(result.view.context.values.transporterType).toBe('')
  })

  it('Should hold a commercial choice and send the trader to the commercial details form', async () => {
    const result = await driveHandler(postHandler, {
      payload: { transporterType: COMMERCIAL }
    })

    expect(chosenTypeOf(result)).toBe(COMMERCIAL)
    expect(result.response).toEqual({
      redirect: pagePath(
        result.journeyId,
        commercialTransporterDetailsPage.slug
      )
    })
  })

  it('Should hold a private choice and send the trader to the private details form', async () => {
    const result = await driveHandler(postHandler, {
      payload: { transporterType: PRIVATE }
    })

    expect(chosenTypeOf(result)).toBe(PRIVATE)
    expect(result.response).toEqual({
      redirect: pagePath(result.journeyId, privateTransporterDetailsPage.slug)
    })
  })

  it('Should keep the trader on the page with the type-required error when nothing is chosen, leaving the saved type unchanged and logging nothing', async () => {
    const result = await driveHandler(postHandler, {
      seed: { transporterType: PRIVATE },
      payload: {}
    })

    expectRefusedWithTypeRequired(result)
    expect(result.after.transporterType).toBe(PRIVATE)
    expect(chosenTypeOf(result)).toBeUndefined()
    expectNoRefusalLogged(result.logger)
  })

  it('Should keep the trader on the page with the type-required error for a type the page does not offer, leaving the saved type unchanged and logging one refusal', async () => {
    const result = await driveHandler(postHandler, {
      seed: { transporterType: PRIVATE },
      payload: { transporterType: 'Municipal' }
    })

    expectRefusedWithTypeRequired(result)
    expect(result.after.transporterType).toBe(PRIVATE)
    expect(chosenTypeOf(result)).toBeUndefined()
    expectOneRefusalLogged(result.logger, {
      journeyId: result.journeyId,
      errorCodes: ['transporterType'],
      transporterType: 'Municipal'
    })
  })
})
