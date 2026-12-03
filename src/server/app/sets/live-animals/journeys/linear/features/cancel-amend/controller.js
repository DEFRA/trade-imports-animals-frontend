import { copyFor } from '../../../../../../shared/copy.js'
import {
  CANCEL_AMEND_REFUSAL,
  cancelAmendController
} from '../../../../../../shared/notification-actions/cancel-amend.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'
import { cancelAmendPage } from './page.js'

export { CANCEL_AMEND_REFUSAL }

export const { routes } = cancelAmendController({
  page: cancelAmendPage,
  copy: copyFor({ en, cy })
})
