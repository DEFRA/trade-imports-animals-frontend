import { dashboardPath, hubPath, pageRoutePath } from '../paths.js'
import { isStaleConcurrencyRefusal } from '../../engine/index.js'
import { copyJourney } from '../../engine/journey.js'
import { HTTP_STATUS_INTERNAL_SERVER_ERROR } from '../../lib/http-status.js'
import * as kit from '../kit.js'
import { reviewHref } from '../review-page/review-href.js'
import { notificationActionSlugs } from '../notification-action-slugs.js'
import { currentSetId } from '../set-context.js'

const copyStartedFromNotificationView = (request) =>
  request.payload?.copyOrigin === 'notification-view'

const staleCopyRedirectTarget = (request) =>
  copyStartedFromNotificationView(request)
    ? reviewHref(request.params.journeyId, { staleAction: true })
    : `${dashboardPath()}?staleAction=1`

/**
 * The route that copies a notification as a new draft of the same set.
 *
 * @param {object} binding
 * @param {object} binding.page - the set's notification actions page.
 * @param {Function} binding.renderNotificationView - `(request, h, { recoverableError })`,
 * the set's view of a notification, shown when a copy started there fails.
 * @param {Function} binding.renderDashboard - `(request, h, { recoverableError })`,
 * the set's list, shown when a copy started there fails.
 * @returns {{ routes: object[] }}
 */
export const copyNotificationController = ({
  page,
  renderNotificationView,
  renderDashboard
}) => {
  const recoverCopy = (request, h) =>
    copyStartedFromNotificationView(request)
      ? renderNotificationView(request, h, { recoverableError: true })
      : renderDashboard(request, h, { recoverableError: true })

  const copyPost = async (request, h) => {
    const concurrencyToken =
      request.payload?.concurrencyToken != null
        ? Number(request.payload.concurrencyToken)
        : undefined
    try {
      const { failure, value: copied } = await kit.recoverableSave(
        request,
        () =>
          copyJourney(request, h, request.params.journeyId, concurrencyToken),
        async () =>
          (await recoverCopy(request, h)).code(
            HTTP_STATUS_INTERNAL_SERVER_ERROR
          )
      )
      if (failure) {
        return failure
      }
      return copied
        ? h.redirect(hubPath(copied.journeyId))
        : h.redirect(dashboardPath())
    } catch (error) {
      if (isStaleConcurrencyRefusal(error)) {
        request.logger.info(
          {
            setId: currentSetId(),
            journeyId: request.params.journeyId,
            refusal: 'stale-concurrency-token',
            copyOrigin: request.payload?.copyOrigin,
            postedConcurrencyToken: request.payload?.concurrencyToken
          },
          'Copy refused as stale'
        )
        return h.redirect(staleCopyRedirectTarget(request))
      }
      throw error
    }
  }

  return {
    routes: [
      {
        method: 'POST',
        path: pageRoutePath(notificationActionSlugs.copy),
        options: kit.pageRouteOptions(page),
        handler: copyPost
      }
    ]
  }
}
