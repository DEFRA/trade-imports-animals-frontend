import { journeyEventFields } from '../../../../../../../common/helpers/logging/log-fields.js'
import { messageNaming } from '../../../../../../../common/helpers/logging/message-naming.js'
import {
  dashboardPath,
  hubPath,
  pageRoutePath
} from '../../../../../../shared/paths.js'
import { isStaleConcurrencyRefusal } from '../../../../../../engine/index.js'
import { copyJourney } from '../../../../../../engine/journey.js'
import { HTTP_STATUS_INTERNAL_SERVER_ERROR } from '../../../../../../lib/http-status.js'
import * as kit from '../../../../../../shared/kit.js'
import { renderNotificationView } from '../check-answers/controller.js'
import { reviewHref } from '../check-answers/review-href.js'
import { renderDashboard } from '../dashboard/controller.js'
import { notificationActionSlugs } from '../../flow/notification-action-slugs.js'
import { notificationActionsPage } from './page.js'

const copyStartedFromNotificationView = (request) =>
  request.payload?.copyOrigin === 'notification-view'

const recoverCopy = (request, h) =>
  copyStartedFromNotificationView(request)
    ? renderNotificationView(request, h, { recoverableError: true })
    : renderDashboard(request, h, { recoverableError: true })

const staleCopyRedirectTarget = (request) =>
  copyStartedFromNotificationView(request)
    ? reviewHref(request.params.journeyId, { changed: true })
    : `${dashboardPath()}?staleAction=1`

const copyPost = async (request, h) => {
  const concurrencyToken =
    request.payload?.concurrencyToken != null
      ? Number(request.payload.concurrencyToken)
      : undefined
  try {
    const { failure, value: copied } = await kit.recoverableSave(
      request,
      () => copyJourney(request, h, request.params.journeyId, concurrencyToken),
      async () =>
        (await recoverCopy(request, h)).code(HTTP_STATUS_INTERNAL_SERVER_ERROR)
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
        journeyEventFields({
          journeyId: request.params.journeyId,
          reason: 'stale-concurrency-token'
        }),
        messageNaming('Copy refused as stale', {
          copyOrigin: request.payload?.copyOrigin,
          postedConcurrencyToken: request.payload?.concurrencyToken
        })
      )
      return h.redirect(staleCopyRedirectTarget(request))
    }
    throw error
  }
}

export const routes = [
  {
    method: 'POST',
    path: pageRoutePath(notificationActionSlugs.copy),
    options: kit.pageRouteOptions(notificationActionsPage),
    handler: copyPost
  }
]
