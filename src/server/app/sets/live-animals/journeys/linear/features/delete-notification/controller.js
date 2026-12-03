import { copyFor } from '../../../../../../shared/copy.js'
import {
  DELETE_REFUSAL,
  deleteNotificationController
} from '../../../../../../shared/notification-actions/delete-notification.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'
import { deleteSummaryRows } from './view-model/summary.js'
import { deleteNotificationPage as page } from './page.js'

export { DELETE_REFUSAL }

export const { routes } = deleteNotificationController({
  page,
  copy: copyFor({ en, cy }),
  summaryRowsOf: deleteSummaryRows
})
