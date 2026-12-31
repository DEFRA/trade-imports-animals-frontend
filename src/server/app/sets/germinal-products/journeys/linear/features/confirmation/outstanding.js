import * as state from '../../../../../../engine/index.js'
import { copyFor } from '../../../../../../shared/copy.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

const copy = copyFor({ en, cy })

const itahcUploaded = (answers, evaluation) =>
  state
    .collectionView(answers, ['documents'], evaluation)
    .some(({ entry }) => entry.accompanyingDocumentType === 'ITAHC')

export const outstandingItems = (answers, evaluation) =>
  itahcUploaded(answers, evaluation) ? [] : [copy.outstanding.documents]
