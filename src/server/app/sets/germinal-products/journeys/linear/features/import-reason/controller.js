import { copyFor } from '../../../../../../shared/copy.js'
import { importReasonPageController } from '../../../../../../shared/import-reason-page/controller.js'
import { importReasonPage as page } from './page.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

export const { meta, routes } = importReasonPageController({
  page,
  copy: copyFor({ en, cy }),
  reasonCodes: ['internalMarket', 'transit'],
  purposeCodes: [
    'transfer-of-ownership-sale-gift',
    'breeding',
    'research',
    'production'
  ]
})
