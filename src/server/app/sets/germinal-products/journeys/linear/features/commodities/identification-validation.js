import {
  compose,
  dateTextInRange,
  maxText,
  pageValidation
} from '../../../../../../lib/validate/index.js'
import { copyFor } from '../../../../../../shared/copy.js'
import { lineFieldOf } from './consignment-details/fields.js'
import { postedText } from './consignment-details/view-model/values.js'
import { dateTextOf, readDateAnswer } from '../../../../../../shared/kit.js'
import {
  IDENTIFIER_FIELDS,
  IDENTIFIER_FIELD_KINDS
} from './identified-species.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

const errors = copyFor({ en, cy }).identification.errors

export const identifierFieldOf = (name, index) => lineFieldOf({ name }, index)

const isDate = (name) => IDENTIFIER_FIELD_KINDS[name] === 'date'

const lineIndexesOf = ({ stored, lines, answers }) =>
  stored
    ? (answers.commodityLines ?? []).map((_entry, index) => ({ index }))
    : lines

const identifierFieldsOf = (index) =>
  IDENTIFIER_FIELDS.map((name) => [name, identifierFieldOf(name, index)])

const rulesFor = (name, field) => {
  const identifierTextMaxLength = 58
  return isDate(name)
    ? dateTextInRange(field, {
        formatMessage: errors[`${name}Format`],
        invalidMessage: errors[`${name}Invalid`]
      })
    : maxText(field, identifierTextMaxLength, errors[`${name}MaxLength`])
}

const rulesForLines = (_values, context) =>
  compose(
    ...lineIndexesOf(context).flatMap(({ index }) =>
      identifierFieldsOf(index).map(([name, field]) => rulesFor(name, field))
    )
  )

const readPayload = (payload, { lines }) =>
  Object.fromEntries(
    lines.flatMap(({ index }) =>
      identifierFieldsOf(index).map(([, field]) => [
        field,
        postedText(payload[field])
      ])
    )
  )

const readAnswers = ({ commodityLines = [] }) =>
  Object.fromEntries(
    commodityLines.flatMap((entry, index) =>
      identifierFieldsOf(index).map(([name, field]) => [
        field,
        isDate(name) ? dateTextOf(entry[name]) : postedText(entry[name])
      ])
    )
  )

const answersByLine = (values, { lines }) =>
  Object.fromEntries(
    lines.map(({ index }) => [
      index,
      Object.fromEntries(
        identifierFieldsOf(index).map(([name, field]) => [
          name,
          isDate(name) ? readDateAnswer(values, field) : values[field]
        ])
      )
    ])
  )

export const identificationValidation = pageValidation({
  fields: rulesForLines,
  fromPayload: readPayload,
  fromAnswers: readAnswers,
  toAnswers: answersByLine
})
