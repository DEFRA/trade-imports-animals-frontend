import { copyFor } from '../../../../../../shared/copy.js'
import { itahcUploaded } from '../../../../../../shared/confirmation-page/itahc-uploaded.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

const copy = copyFor({ en, cy })

export const outstandingItems = (answers, evaluation) =>
  itahcUploaded(answers, evaluation) ? [] : [copy.outstanding.documents]
