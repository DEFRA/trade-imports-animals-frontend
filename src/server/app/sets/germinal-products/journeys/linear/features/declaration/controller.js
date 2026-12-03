import { declarationPageController } from '../../../../../../shared/declaration-page/controller.js'
import { confirmationPage } from '../confirmation/page.js'
import { isReviewRefused } from '../check-answers/refusal.js'
import { declarationPage as page } from './page.js'

export const { meta, routes } = declarationPageController({
  page,
  confirmationPage,
  isReviewRefused
})
