import { copyFor } from '../../../../../../shared/copy.js'
import { deleteNotificationController } from '../../../../../../shared/notification-actions/delete-notification.js'
import { germinalSummaryRowsFor } from '../commodities/summary-figures.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'
import { deleteNotificationPage as page } from './page.js'

const copy = copyFor({ en, cy })

export const { routes } = deleteNotificationController({
  page,
  copy,
  summaryRowsOf: germinalSummaryRowsFor(copy)
})
