import { copyFor } from '../../../../../../shared/copy.js'
import { importReasonPageController } from '../../../../../../shared/import-reason-page/controller.js'
import * as importReasonPurpose from '../../../../../../services/import-reason-purpose/index.js'
import { importReasonPage as page } from './page.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

const valuesOf = (options) => options.map(({ value }) => value)

export const { meta, routes } = importReasonPageController({
  page,
  copy: copyFor({ en, cy }),
  reasonCodes: valuesOf(importReasonPurpose.reasons()),
  purposeCodes: valuesOf(importReasonPurpose.purposes())
})
