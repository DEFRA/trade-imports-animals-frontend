import * as state from '../../../../../../engine/index.js'
import { copyFor } from '../../../../../../shared/copy.js'
import { anyIdentificationRecordHasBlankField } from '../commodities/animal-identification/blank-identification-fields.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

const copy = copyFor({ en, cy })

const itahcUploaded = (answers, evaluation) =>
  state
    .collectionView(answers, ['documents'], evaluation)
    .some(({ entry }) => entry.accompanyingDocumentType === 'ITAHC')

const certificateItems = (answers, evaluation) =>
  itahcUploaded(answers, evaluation) ? [] : [copy.outstanding.documents]

const identifierItems = (answers, evaluation) =>
  anyIdentificationRecordHasBlankField(answers, evaluation)
    ? [copy.outstanding.completeIdentifiers]
    : []

export const outstandingItems = (answers, evaluation) => [
  ...certificateItems(answers, evaluation),
  ...identifierItems(answers, evaluation)
]
