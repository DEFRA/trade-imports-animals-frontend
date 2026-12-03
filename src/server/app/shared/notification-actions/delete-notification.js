import { dashboardPath, pagePath, pageRoutePath } from '../paths.js'
import * as state from '../../engine/index.js'
import { softDeleteJourney } from '../../engine/journey.js'
import { HTTP_STATUS_INTERNAL_SERVER_ERROR } from '../../lib/http-status.js'
import * as kit from '../kit.js'
import { reviewHref } from '../review-page/review-href.js'
import { logActionRefused } from './refusal-log.js'

const view = 'shared/notification-actions/delete-notification'

export const DELETE_REFUSAL = Object.freeze({
  notDeletable: 'not-deletable',
  journeyNotFound: 'journey-not-found'
})

const deletable = (journey) =>
  journey.status === state.DRAFT ||
  journey.status === state.SUBMITTED ||
  journey.status === state.AMEND

const redirectDeleteRefused = (request, h, { journeyId, status }, refusal) => {
  logActionRefused(request, { journeyId, status, refusal }, 'Delete refused')
  return h.redirect(dashboardPath())
}

/**
 * The page that asks a trader to confirm deleting a notification.
 *
 * @param {object} binding
 * @param {object} binding.page - the set's delete page.
 * @param {object} binding.copy - the set's copy for the page.
 * @param {Function} binding.summaryRowsOf - `(journey, answers, evaluation) =>
 * Promise<object[]>`, the rows that identify the notification.
 * @returns {{ routes: object[] }}
 */
export const deleteNotificationController = ({ page, copy, summaryRowsOf }) => {
  const render = async (
    h,
    journey,
    answers,
    evaluation,
    { recoverableError = false } = {}
  ) => {
    const viewHref = reviewHref(journey.journeyId)
    return h.view(view, {
      ...kit.base(copy.title, {
        backLink: viewHref,
        journey,
        recoverableError,
        showJourneyStrip: false
      }),
      heading: copy.title,
      copy,
      summaryRows: await summaryRowsOf(journey, answers, evaluation),
      deleteAction: pagePath(journey.journeyId, page.slug),
      viewHref
    })
  }

  const get = async (request, h) => {
    const { journey, answers, evaluation } = await state.get(request, h)
    return deletable(journey)
      ? render(h, journey, answers, evaluation)
      : redirectDeleteRefused(request, h, journey, DELETE_REFUSAL.notDeletable)
  }

  const post = async (request, h) => {
    const { journey, answers, evaluation } = await state.get(request, h)
    if (!deletable(journey)) {
      return redirectDeleteRefused(
        request,
        h,
        journey,
        DELETE_REFUSAL.notDeletable
      )
    }

    const { failure, value: deleted } = await kit.recoverableSave(
      request,
      () => softDeleteJourney(request, h, request.params.journeyId),
      async () => {
        const response = await render(h, journey, answers, evaluation, {
          recoverableError: true
        })
        return response.code(HTTP_STATUS_INTERNAL_SERVER_ERROR)
      }
    )
    if (failure) {
      return failure
    }

    return deleted
      ? h.redirect(`${dashboardPath()}?deleted=1`)
      : redirectDeleteRefused(
          request,
          h,
          { journeyId: request.params.journeyId },
          DELETE_REFUSAL.journeyNotFound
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
