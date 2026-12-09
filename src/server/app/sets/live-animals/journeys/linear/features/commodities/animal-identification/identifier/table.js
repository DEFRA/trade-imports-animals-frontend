import { copyFor } from '../../../../../../../../shared/copy.js'
import { copy as en } from '../../copy/copy.en.js'
import { copy as cy } from '../../copy/copy.cy.js'
import { scopedFields } from './fields.js'
import { CHOSEN_FROM_A_LIST, kindOf } from './kinds.js'

const copy = copyFor({ en, cy }).identification

export const identifierColumns = (commodityCode, speciesLatinName) =>
  scopedFields(commodityCode, speciesLatinName).map((field) => [
    field.id,
    field.label
  ])

export const identifierCellText = (unit, id) => {
  const stored = unit[id] ?? ''
  if (stored === '' || kindOf(id) !== CHOSEN_FROM_A_LIST) {
    return stored
  }
  return copy.classifications[stored] ?? stored
}
