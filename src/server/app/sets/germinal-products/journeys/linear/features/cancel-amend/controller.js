import { copyFor } from '../../../../../../shared/copy.js'
import { cancelAmendController } from '../../../../../../shared/notification-actions/cancel-amend.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'
import { cancelAmendPage } from './page.js'

export const { routes } = cancelAmendController({
  page: cancelAmendPage,
  copy: copyFor({ en, cy })
})
