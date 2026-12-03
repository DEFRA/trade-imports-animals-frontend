import { copyFor } from '../../../../../../shared/copy.js'
import { amendNotificationController } from '../../../../../../shared/notification-actions/amend.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'
import { amendPage as page } from './page.js'

export const { routes } = amendNotificationController({
  page,
  copy: copyFor({ en, cy })
})
