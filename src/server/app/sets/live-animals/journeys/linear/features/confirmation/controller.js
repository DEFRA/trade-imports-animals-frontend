import { copyFor } from '../../../../../../shared/copy.js'
import { confirmationPageController } from '../../../../../../shared/confirmation-page/controller.js'
import { declarationPage } from '../declaration/page.js'
import { confirmationPage as page } from './page.js'
import { outstandingItems } from './outstanding.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

export const { routes } = confirmationPageController({
  page,
  copy: copyFor({ en, cy }),
  declarationPage,
  outstandingItems
})
