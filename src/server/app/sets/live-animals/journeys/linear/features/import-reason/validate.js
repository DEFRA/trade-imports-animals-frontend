import {
  compose,
  oneOf,
  pageValidation,
  requiredDateText,
  requiredOneOf
} from '../../../../../../lib/validate/index.js'
import { dateTextOf, readDateAnswer } from '../../../../../../shared/kit.js'
import { copyFor } from '../../../../../../shared/copy.js'
import * as countries from '../../../../../../services/countries/index.js'
import * as importReasonPurpose from '../../../../../../services/import-reason-purpose/index.js'
import * as ports from '../../../../../../services/ports/index.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

const copy = copyFor({ en, cy })

export const PURPOSE_FIELD = 'purposeInInternalMarket'
const TRANSHIPMENT_COUNTRY_FIELD = 'transhipmentDestinationCountry'
const TRANSIT_COUNTRY_FIELD = 'transitDestinationCountry'
const TRANSIT_PORT_FIELD = 'transitPortOfExit'
const TEMPORARY_ADMISSION_PORT_FIELD = 'temporaryAdmissionPortOfExit'
export const TEMPORARY_ADMISSION_DATE_FIELD = 'temporaryAdmissionExitDate'
const REASON_FIELD = 'reasonForImport'

const CHOICE_NOT_OFFERED_REFUSAL = 'choice-not-offered'

const REVEALS = Object.freeze({
  internalMarket: [{ field: PURPOSE_FIELD, answer: 'purposeInInternalMarket' }],
  transhipmentOrOnwardTravel: [
    { field: TRANSHIPMENT_COUNTRY_FIELD, answer: 'destinationCountry' }
  ],
  transit: [
    { field: TRANSIT_PORT_FIELD, answer: 'portOfExit' },
    { field: TRANSIT_COUNTRY_FIELD, answer: 'destinationCountry' }
  ],
  temporaryAdmissionHorses: [
    { field: TEMPORARY_ADMISSION_DATE_FIELD, answer: 'exitDate' },
    { field: TEMPORARY_ADMISSION_PORT_FIELD, answer: 'portOfExit' }
  ],
  reEntry: []
})

const revealsFor = (reasonForImport) =>
  Object.hasOwn(REVEALS, reasonForImport) ? REVEALS[reasonForImport] : []

const REVEALED_FIELDS = Object.values(REVEALS).flat()

const ANSWER_OF_FIELD = Object.fromEntries(
  REVEALED_FIELDS.map(({ field, answer }) => [field, answer])
)

const FIELDS_BY_ANSWER = REVEALED_FIELDS.reduce((map, { field, answer }) => {
  map[answer] = [...(map[answer] ?? []), field]
  return map
}, {})

const fieldsToBlankWhenStale = (field) =>
  FIELDS_BY_ANSWER[ANSWER_OF_FIELD[field]] ?? [field]

const reasonCodes = () =>
  importReasonPurpose.reasons().map((option) => option.value)

const purposeCodes = () =>
  importReasonPurpose.purposes().map((option) => option.value)

const countryCodes = async () =>
  (await countries.countryAndSubdivisionOptionsNamedWithCountry()).map(
    ({ value }) => value
  )

const portCodes = async () => (await ports.list()).map((port) => port.code)

const countryRule = async (field, stored) =>
  stored
    ? oneOf(field, await countryCodes(), copy.errors.countryNoLongerAvailable)
    : requiredOneOf(field, await countryCodes(), copy.errors.countryRequired)

const portRule = async (field, stored) =>
  stored
    ? oneOf(field, await portCodes(), copy.errors.portNoLongerAvailable)
    : requiredOneOf(field, await portCodes(), copy.errors.portRequired)

const RULES = Object.freeze({
  [PURPOSE_FIELD]: async (stored) =>
    stored
      ? compose()
      : requiredOneOf(
          PURPOSE_FIELD,
          purposeCodes(),
          copy.errors.purposeRequired
        ),
  [TRANSHIPMENT_COUNTRY_FIELD]: (stored) =>
    countryRule(TRANSHIPMENT_COUNTRY_FIELD, stored),
  [TRANSIT_COUNTRY_FIELD]: (stored) =>
    countryRule(TRANSIT_COUNTRY_FIELD, stored),
  [TRANSIT_PORT_FIELD]: (stored) => portRule(TRANSIT_PORT_FIELD, stored),
  [TEMPORARY_ADMISSION_PORT_FIELD]: (stored) =>
    portRule(TEMPORARY_ADMISSION_PORT_FIELD, stored),
  [TEMPORARY_ADMISSION_DATE_FIELD]: async (stored) =>
    stored
      ? compose()
      : requiredDateText(TEMPORARY_ADMISSION_DATE_FIELD, {
          required: copy.errors.dateRequired,
          invalid: copy.errors.dateInvalid
        })
})

const OFFERED_CODES = Object.freeze({
  [REASON_FIELD]: async () => reasonCodes(),
  [PURPOSE_FIELD]: async () => purposeCodes(),
  [TRANSHIPMENT_COUNTRY_FIELD]: countryCodes,
  [TRANSIT_COUNTRY_FIELD]: countryCodes,
  [TRANSIT_PORT_FIELD]: portCodes,
  [TEMPORARY_ADMISSION_PORT_FIELD]: portCodes
})

const revealsOf = (reason) =>
  reasonCodes().includes(reason) ? revealsFor(reason) : []

const fields = async (values, { stored } = {}) =>
  compose(
    oneOf(REASON_FIELD, reasonCodes()),
    ...(await Promise.all(
      revealsOf(values.reasonForImport).map((reveal) =>
        RULES[reveal.field](stored)
      )
    ))
  )

const choicesPostedButNotOffered = async (values) => {
  const refused = {}
  const postedChoices = [
    REASON_FIELD,
    ...revealsOf(values.reasonForImport)
      .map(({ field }) => field)
      .filter((field) => field in OFFERED_CODES)
  ]
  for (const field of postedChoices) {
    const offered = await OFFERED_CODES[field]()
    if (values[field] !== '' && !offered.includes(values[field])) {
      refused[field] = values[field]
    }
  }
  return refused
}

const checks = async (values, { stored }) => {
  if (stored) {
    return {}
  }
  const refusedChoices = await choicesPostedButNotOffered(values)
  return Object.keys(refusedChoices).length > 0
    ? {
        errors: {},
        refusal: { reason: CHOICE_NOT_OFFERED_REFUSAL, refusedChoices }
      }
    : {}
}

const fromPayload = (payload) => ({
  [REASON_FIELD]: payload[REASON_FIELD] ?? '',
  [PURPOSE_FIELD]: payload[PURPOSE_FIELD] ?? '',
  [TRANSHIPMENT_COUNTRY_FIELD]: payload[TRANSHIPMENT_COUNTRY_FIELD] ?? '',
  [TRANSIT_COUNTRY_FIELD]: payload[TRANSIT_COUNTRY_FIELD] ?? '',
  [TRANSIT_PORT_FIELD]: payload[TRANSIT_PORT_FIELD] ?? '',
  [TEMPORARY_ADMISSION_PORT_FIELD]:
    payload[TEMPORARY_ADMISSION_PORT_FIELD] ?? '',
  [TEMPORARY_ADMISSION_DATE_FIELD]: String(
    payload[TEMPORARY_ADMISSION_DATE_FIELD] ?? ''
  ).trim()
})

const fromAnswers = (answers) => ({
  [REASON_FIELD]: answers.reasonForImport ?? '',
  [PURPOSE_FIELD]: answers.purposeInInternalMarket ?? '',
  [TRANSHIPMENT_COUNTRY_FIELD]: answers.destinationCountry ?? '',
  [TRANSIT_COUNTRY_FIELD]: answers.destinationCountry ?? '',
  [TRANSIT_PORT_FIELD]: answers.portOfExit ?? '',
  [TEMPORARY_ADMISSION_PORT_FIELD]: answers.portOfExit ?? '',
  [TEMPORARY_ADMISSION_DATE_FIELD]: dateTextOf(answers.exitDate)
})

const toAnswers = (values) => ({
  reasonForImport: values.reasonForImport,
  ...Object.fromEntries(
    revealsFor(values.reasonForImport).map(({ field, answer }) => [
      answer,
      field === TEMPORARY_ADMISSION_DATE_FIELD
        ? readDateAnswer(values, field)
        : values[field]
    ])
  )
})

export const validation = pageValidation({
  fields,
  checks,
  fromPayload,
  fromAnswers,
  toAnswers,
  blanks: fieldsToBlankWhenStale
})
