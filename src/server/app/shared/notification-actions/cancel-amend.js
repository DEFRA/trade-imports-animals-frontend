import { dashboardPath, pagePath, pageRoutePath } from '../paths.js'
import * as state from '../../engine/index.js'
import { cancelAmendJourney } from '../../engine/journey.js'
import { HTTP_STATUS_INTERNAL_SERVER_ERROR } from '../../lib/http-status.js'
import * as kit from '../kit.js'
import { reviewHref } from '../review-page/review-href.js'
import { logActionRefused } from './refusal-log.js'

const view = 'shared/notification-actions/cancel-amend'

export const CANCEL_AMEND_REFUSAL = Object.freeze({
  notInAmend: 'not-in-amend',
  journeyNotFound: 'journey-not-found'
})

/**
 * The page that asks a trader to confirm cancelling an amendment.
 *
 * @param {object} binding
 * @param {object} binding.page - the set's cancel-amend page.
 * @param {object} binding.copy - the set's copy for the page.
 * @returns {{ routes: object[] }}
 */
export const cancelAmendController = ({ page, copy }) => {
  const render = (h, journey, { recoverableError = false } = {}) =>
    h.view(view, {
      ...kit.base(copy.title, {
        journey,
        recoverableError,
        showJourneyStrip: false
      }),
      heading: copy.title,
      copy,
      cancelAction: pagePath(journey.journeyId, kit.CANCEL_AMEND_SLUG),
      goBackHref: reviewHref(journey.journeyId)
    })

  const redirectNotInAmend = (request, h, journey) => {
    logActionRefused(
      request,
      {
        journeyId: journey.journeyId,
        status: journey.status,
        refusal: CANCEL_AMEND_REFUSAL.notInAmend
      },
      'Cancel amend refused'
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

    if (!restored) {
      logActionRefused(
        request,
        {
          journeyId: request.params.journeyId,
          refusal: CANCEL_AMEND_REFUSAL.journeyNotFound
        },
        'Cancel amend refused'
      )
      return h.redirect(dashboardPath())
    }
    return h.redirect(`${reviewHref(restored.journeyId)}?cancelled=1`)
  }

  return {
    routes: [
      {
        method: 'GET',
        path: pageRoutePath(kit.CANCEL_AMEND_SLUG),
        options: kit.pageRouteOptions(page),
        handler: get
      },
      {
        method: 'POST',
        path: pageRoutePath(kit.CANCEL_AMEND_SLUG),
        options: kit.pageRouteOptions(page),
        handler: post
      }
    ]
  }
}
