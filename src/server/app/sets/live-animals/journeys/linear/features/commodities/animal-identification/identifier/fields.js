import {
  compose,
  dateText,
  maxText,
  oneOf
} from '../../../../../../../../lib/validate/index.js'
import { appliesForGateValue } from '../../../../../../../../bridge/applicability.js'
import * as commodities from '../../../../../../services/commodities/index.js'
import { copyFor } from '../../../../../../../../shared/copy.js'
import { readDateAnswer } from '../../../../../../../../shared/kit.js'
import { copy as en } from '../../copy/copy.en.js'
import { copy as cy } from '../../copy/copy.cy.js'
import { fieldName } from '../fields.js'
import { CHOSEN_FROM_A_LIST, PICKED_FROM_A_CALENDAR, kindOf } from './kinds.js'

const copy = copyFor({ en, cy }).identification

const IDENTIFIER_MAX_MESSAGES = copy.errors.identifierMax

const DATE_INVALID_MESSAGES = copy.errors.dateInvalid

const MAX_TYPED_LENGTH = 58

const fieldFor = (id, commodityCode) => {
  const kind = kindOf(id)
  if (kind === CHOSEN_FROM_A_LIST) {
    return {
      id,
      label: copy.identifierLabels[id],
      kind,
      choices: commodities.classificationsFor(commodityCode)
    }
  }
  if (kind === PICKED_FROM_A_CALENDAR) {
    return {
      id,
      label: copy.identifierLabels[id],
      kind,
      hint: copy.dateHint
    }
  }
  return { id, label: copy.identifierLabels[id], kind }
}

export const scopedFields = (commodityCode, speciesLatinName) =>
  commodities
    .identificationFieldsFor(commodityCode)
    .filter((id) => appliesForGateValue(id, commodityCode, speciesLatinName))
    .map((id) => fieldFor(id, commodityCode))

const checkFor = (field, index) => {
  const name = fieldName(field.id, index)
  if (field.kind === CHOSEN_FROM_A_LIST) {
    return oneOf(name, field.choices, copy.errors.classificationNotAChoice)
  }
  if (field.kind === PICKED_FROM_A_CALENDAR) {
    return dateText(name, DATE_INVALID_MESSAGES[field.id])
  }
  return maxText(name, MAX_TYPED_LENGTH, IDENTIFIER_MAX_MESSAGES[field.id])
}

export const identifierChecksFor = (commodityCode, speciesLatinName, index) =>
  compose(
    ...scopedFields(commodityCode, speciesLatinName).map((field) =>
      checkFor(field, index)
    )
  )

export const identifierValuesFromPayload = (
  payload,
  commodityCode,
  speciesLatinName,
  index
) =>
  Object.fromEntries(
    scopedFields(commodityCode, speciesLatinName).map((field) => [
      field.id,
      (payload[fieldName(field.id, index)] ?? '').trim()
    ])
  )

export const blankValuesFor = (commodityCode, speciesLatinName) =>
  Object.fromEntries(
    scopedFields(commodityCode, speciesLatinName).map((field) => [field.id, ''])
  )

/** The typed answers as the unit record stores them: a date as its parts. */
export const storedIdentifierValues = (values) =>
  Object.fromEntries(
    Object.entries(values).map(([id, value]) =>
      kindOf(id) === PICKED_FROM_A_CALENDAR
        ? [id, readDateAnswer(values, id)]
        : [id, value]
    )
  )
