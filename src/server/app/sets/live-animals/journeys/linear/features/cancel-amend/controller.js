import { journeyEventFields } from '../../../../../../../common/helpers/logging/log-fields.js'
import { messageNaming } from '../../../../../../../common/helpers/logging/message-naming.js'
import {
  dashboardPath,
  pagePath,
  pageRoutePath
} from '../../../../../../shared/paths.js'
import { TEMPLATES } from '../../config.js'
import * as state from '../../../../../../engine/index.js'
import { cancelAmendJourney } from '../../../../../../engine/journey.js'
import { HTTP_STATUS_INTERNAL_SERVER_ERROR } from '../../../../../../lib/http-status.js'
import * as kit from '../../../../../../shared/kit.js'
import { copyFor } from '../../../../../../shared/copy.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'
import { reviewHref } from '../check-answers/review-href.js'
import { cancelAmendPage } from './page.js'

const { CANCEL_AMEND_SLUG } = kit

const view = `${TEMPLATES}/features/cancel-amend/template`
const copy = copyFor({ en, cy })

export const CANCEL_AMEND_REFUSAL = Object.freeze({
  notInAmend: 'not-in-amend'
})

const cancelPath = (journeyId) => pagePath(journeyId, CANCEL_AMEND_SLUG)

const render = (h, journey, { recoverableError = false } = {}) =>
  h.view(view, {
    ...kit.base(copy.title, {
      journey,
      recoverableError,
      showJourneyStrip: false
    }),
    heading: copy.title,
    copy,
    cancelAction: cancelPath(journey.journeyId),
    goBackHref: reviewHref(journey.journeyId)
  })

const redirectNotInAmend = (request, h, journey) => {
  request.logger.info(
    journeyEventFields({
      journeyId: journey.journeyId,
      reason: CANCEL_AMEND_REFUSAL.notInAmend
    }),
    messageNaming('Cancel amend refused', { status: journey.status })
  )
  return h.redirect(dashboardPath())
}

const get = async (request, h) => {
  const { journey } = await state.get(request, h)
  return journey.status === state.AMEND
    ? render(h, journey)
    : redirectNotInAmend(request, h, journey)
}

const post = async (request, h) => {
  const { journey } = await state.get(request, h)
  if (journey.status !== state.AMEND) {
    return redirectNotInAmend(request, h, journey)
  }

  const { failure, value: restored } = await kit.recoverableSave(
    request,
    () => cancelAmendJourney(request, h, request.params.journeyId),
    () =>
      render(h, journey, { recoverableError: true }).code(
        HTTP_STATUS_INTERNAL_SERVER_ERROR
      )
  )
  if (failure) {
    return failure
  }

  return restored
    ? h.redirect(`${reviewHref(restored.journeyId)}?cancelled=1`)
    : h.redirect(dashboardPath())
}

export const routes = [
  {
    method: 'GET',
    path: pageRoutePath(CANCEL_AMEND_SLUG),
    options: kit.pageRouteOptions(cancelAmendPage),
    handler: get
  },
  {
    method: 'POST',
    path: pageRoutePath(CANCEL_AMEND_SLUG),
    options: kit.pageRouteOptions(cancelAmendPage),
    handler: post
  }
]
