import { copyFor } from '../../../../../../shared/copy.js'
import { itahcUploaded } from '../../../../../../shared/confirmation-page/itahc-uploaded.js'
import { anyLineIsShortOfIdentifiedAnimals } from '../commodities/animal-identification/identified-animals.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

const copy = copyFor({ en, cy })

const certificateItems = (answers, evaluation) =>
  itahcUploaded(answers, evaluation) ? [] : [copy.outstanding.documents]

const identifierItems = (answers, evaluation) =>
  anyLineIsShortOfIdentifiedAnimals(answers, evaluation)
    ? [copy.outstanding.completeIdentifiers]
    : []

export const outstandingItems = (answers, evaluation) => [
  ...certificateItems(answers, evaluation),
  ...identifierItems(answers, evaluation)
]
