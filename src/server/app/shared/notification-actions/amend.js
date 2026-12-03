import { dashboardPath, pagePath, pageRoutePath } from '../paths.js'
import * as state from '../../engine/index.js'
import { amendableJourney, amendJourney } from '../../engine/journey.js'
import { organisationIdOf } from '../../../common/helpers/organisation-id.js'
import { HTTP_STATUS_INTERNAL_SERVER_ERROR } from '../../lib/http-status.js'
import * as kit from '../kit.js'
import { reviewHref } from '../review-page/review-href.js'
import { currentSetId } from '../set-context.js'
import { logActionRefused } from './refusal-log.js'

const view = 'shared/notification-actions/amend'

export const AMEND_REFUSAL = Object.freeze({
  notStarted: 'amendment-not-started'
})

/**
 * The page that asks a trader to confirm amending a submitted notification.
 *
 * @param {object} binding
 * @param {object} binding.page - the set's amend page.
 * @param {object} binding.copy - the set's copy for the page.
 * @param {Function} [binding.summaryRowsOf] - `(journey, answers, evaluation) =>
 * Promise<object[]>`, the rows that identify the notification. The page shows
 * no summary without it.
 * @param {boolean} [binding.showJourneyStrip] - whether the status strip shows.
 * @returns {{ routes: object[] }}
 */
export const amendNotificationController = ({
  page,
  copy,
  summaryRowsOf,
  showJourneyStrip = true
}) => {
  const summaryRowsFor = async (request, h, journey) => {
    if (!summaryRowsOf) {
      return undefined
    }
    const { answers, evaluation } = await state.get(request, h)
    return summaryRowsOf(journey, answers, evaluation)
  }

  const render = async (
    request,
    h,
    journey,
    { recoverableError = false } = {}
  ) =>
    h.view(view, {
      ...kit.base(copy.title, {
        backLink: reviewHref(journey.journeyId),
        journey,
        recoverableError,
        showJourneyStrip
      }),
      heading: copy.title,
      copy,
      summaryRows: await summaryRowsFor(request, h, journey),
      confirmAction: pagePath(journey.journeyId, page.slug),
      goBackHref: reviewHref(journey.journeyId)
    })

  const get = async (request, h) => {
    const journey = await amendableJourney(request, h, request.params.journeyId)
    return journey ? render(request, h, journey) : h.redirect(dashboardPath())
  }

  const post = async (request, h) => {
    const { journeyId } = request.params
    const journey = await amendableJourney(request, h, journeyId)
    if (!journey) {
      return h.redirect(dashboardPath())
    }

    const { failure, value: started } = await kit.recoverableSave(
      request,
      () => amendJourney(request, h, journey),
      async () =>
        (await render(request, h, journey, { recoverableError: true })).code(
          HTTP_STATUS_INTERNAL_SERVER_ERROR
        )
    )
    if (failure) {
      return failure
    }

    if (!started) {
      logActionRefused(
        request,
        { journeyId, refusal: AMEND_REFUSAL.notStarted },
        'Amend refused'
      )
      return h.redirect(dashboardPath())
    }

    request.logger.info(
      {
        setId: currentSetId(),
        journeyId: started.journeyId,
        organisationId: organisationIdOf(request)
      },
      'Amendment started'
    )
    return h.redirect(
      kit.withTrail(pagePath(started.journeyId, kit.CYA_SLUG), [
        kit.TRAIL_START.dashboard
      ])
    )
  }

  return {
    routes: [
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
  }
}
