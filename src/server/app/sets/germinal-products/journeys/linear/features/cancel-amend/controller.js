import { journeyLogArguments } from '../../../../../../../common/helpers/logging/journey-log-arguments.js'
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
import { reviewHref } from '../check-answers/review-href.js'
import { currentSetId } from '../../../../../../shared/set-context.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'
import { cancelAmendPage as page } from './page.js'

const view = `${TEMPLATES}/features/cancel-amend/template`
const copy = copyFor({ en, cy })

export const CANCEL_AMEND_REFUSAL = Object.freeze({
  notInAmend: 'not-in-amend',
  journeyNotFound: 'journey-not-found'
})

const render = (h, journey, { recoverableError = false } = {}) =>
  h.view(view, {
    ...kit.base(copy.title, {
      journey,
      recoverableError,
      showJourneyStrip: false
    }),
    heading: copy.title,
    copy,
    cancelAction: pagePath(journey.journeyId, page.slug),
    goBackHref: reviewHref(journey.journeyId)
  })

const redirectCancelAmendRefused = (
  request,
  h,
  { journeyId, status },
  reason
) => {
  request.logger.info(
    ...journeyLogArguments(
      { journeyId, reason, status, setId: currentSetId() },
      'Cancel amend refused'
    )
  )
  return h.redirect(dashboardPath())
}

const get = async (request, h) => {
  const { journey } = await state.get(request, h)
  return journey.status === state.AMEND
    ? render(h, journey)
    : redirectCancelAmendRefused(
        request,
        h,
        journey,
        CANCEL_AMEND_REFUSAL.notInAmend
      )
}

const post = async (request, h) => {
  const { journey } = await state.get(request, h)
  if (journey.status !== state.AMEND) {
    return redirectCancelAmendRefused(
      request,
      h,
      journey,
      CANCEL_AMEND_REFUSAL.notInAmend
    )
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
    : redirectCancelAmendRefused(
        request,
        h,
        { journeyId: request.params.journeyId },
        CANCEL_AMEND_REFUSAL.journeyNotFound
      )
}

export const routes = [
  {
    method: 'GET',
    path: pageRoutePath(page.slug),
    options: kit.pageRouteOptions(page),
    handler: get
  },
  {
    method: 'POST',
    path: pageRoutePath(page.slug),
    options: kit.pageRouteOptions(page),
    handler: post
  }
]
