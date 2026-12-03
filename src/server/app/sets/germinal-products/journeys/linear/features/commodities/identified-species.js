import { isBlank } from '../../../../../../lib/answered.js'
import { linesOf } from '../../../../../../shared/consignment-details-page/lines.js'

export const IDENTIFIER_FIELD_KINDS = {
  donorNameOrId: 'text',
  collectionDate: 'date',
  productionDate: 'date',
  identificationMark: 'text'
}

export const IDENTIFIER_FIELDS = Object.keys(IDENTIFIER_FIELD_KINDS)

export const speciesIsIdentified = (entry) =>
  IDENTIFIER_FIELDS.some((field) => !isBlank(entry[field]))

export const everySpeciesIsIdentified = (answers, evaluation) =>
  linesOf(answers, evaluation).every(({ entry }) => speciesIsIdentified(entry))
