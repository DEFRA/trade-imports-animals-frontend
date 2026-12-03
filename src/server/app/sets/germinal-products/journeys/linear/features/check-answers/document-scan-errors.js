import { copyFor } from '../../../../../../shared/copy.js'
import { documentScanCardErrorsOf } from '../../../../../../shared/documents-page/scan/card-errors.js'
import { copy as en } from '../documents/copy/copy.en.js'
import { copy as cy } from '../documents/copy/copy.cy.js'

export const documentScanCardErrors = documentScanCardErrorsOf(
  copyFor({ en, cy })
)
