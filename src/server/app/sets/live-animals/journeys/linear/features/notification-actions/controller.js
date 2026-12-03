import { copyNotificationController } from '../../../../../../shared/notification-actions/copy-notification.js'
import { renderNotificationView } from '../check-answers/controller.js'
import { renderDashboard } from '../dashboard/controller.js'
import { notificationActionsPage } from './page.js'

export const { routes } = copyNotificationController({
  page: notificationActionsPage,
  renderNotificationView,
  renderDashboard
})
