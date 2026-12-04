import {
  compose,
  oneOf,
  pageValidation,
  requiredOneOf
} from '../../../../../../lib/validate/index.js'
import { copyFor } from '../../../../../../shared/copy.js'
import * as countries from '../../../../../../services/countries/index.js'
import * as ports from '../../../../../../services/ports/index.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

const copy = copyFor({ en, cy })

export const REASON_CODES = Object.freeze(['internalMarket', 'transit'])
export const PURPOSE_CODES = Object.freeze([
  'transfer-of-ownership-sale-gift',
  'breeding',
  'research',
  'production'
])

export const PURPOSE_FIELD = 'purposeInInternalMarket'
const TRANSIT_COUNTRY_FIELD = 'transitDestinationCountry'
const TRANSIT_PORT_FIELD = 'transitPortOfExit'
const REASON_FIELD = 'reasonForImport'

const CHOICE_NOT_OFFERED_REFUSAL = 'choice-not-offered'

const REVEALS = Object.freeze({
  internalMarket: [{ field: PURPOSE_FIELD, answer: 'purposeInInternalMarket' }],
  transit: [
    { field: TRANSIT_PORT_FIELD, answer: 'portOfExit' },
    { field: TRANSIT_COUNTRY_FIELD, answer: 'destinationCountry' }
  ]
})

const revealsFor = (reasonForImport) =>
  Object.hasOwn(REVEALS, reasonForImport) ? REVEALS[reasonForImport] : []

const countryCodes = async () =>
  (await countries.countryAndSubdivisionOptionsNamedWithCountry()).map(
    ({ value }) => value
  )

const portCodes = async () => (await ports.list()).map((port) => port.code)

const RULES = Object.freeze({
  [PURPOSE_FIELD]: async (stored) =>
    stored
      ? compose()
      : requiredOneOf(
          PURPOSE_FIELD,
          PURPOSE_CODES,
          copy.errors.purposeRequired
        ),
  [TRANSIT_COUNTRY_FIELD]: async (stored) =>
    stored
      ? oneOf(
          TRANSIT_COUNTRY_FIELD,
          await countryCodes(),
          copy.errors.countryNoLongerAvailable
        )
      : requiredOneOf(
          TRANSIT_COUNTRY_FIELD,
          await countryCodes(),
          copy.errors.countryRequired
        ),
  [TRANSIT_PORT_FIELD]: async (stored) =>
    stored
      ? oneOf(
          TRANSIT_PORT_FIELD,
          await portCodes(),
          copy.errors.portNoLongerAvailable
        )
      : requiredOneOf(
          TRANSIT_PORT_FIELD,
          await portCodes(),
          copy.errors.portRequired
        )
})

const OFFERED_CODES = Object.freeze({
  [REASON_FIELD]: async () => REASON_CODES,
  [PURPOSE_FIELD]: async () => PURPOSE_CODES,
  [TRANSIT_COUNTRY_FIELD]: countryCodes,
  [TRANSIT_PORT_FIELD]: portCodes
})

const fields = async (values, { stored } = {}) =>
  compose(
    oneOf(REASON_FIELD, REASON_CODES),
    ...(await Promise.all(
      revealsFor(values.reasonForImport).map((reveal) =>
        RULES[reveal.field](stored)
      )
    ))
  )

const choicesPostedButNotOffered = async (values) => {
  const refused = {}
  const postedChoices = [
    REASON_FIELD,
    ...revealsFor(values.reasonForImport).map(({ field }) => field)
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
  [TRANSIT_COUNTRY_FIELD]: payload[TRANSIT_COUNTRY_FIELD] ?? '',
  [TRANSIT_PORT_FIELD]: payload[TRANSIT_PORT_FIELD] ?? ''
})

const fromAnswers = (answers) => ({
  [REASON_FIELD]: answers.reasonForImport ?? '',
  [PURPOSE_FIELD]: answers.purposeInInternalMarket ?? '',
  [TRANSIT_COUNTRY_FIELD]: answers.destinationCountry ?? '',
  [TRANSIT_PORT_FIELD]: answers.portOfExit ?? ''
})

const toAnswers = (values) => ({
  reasonForImport: values.reasonForImport,
  ...Object.fromEntries(
    revealsFor(values.reasonForImport).map(({ field, answer }) => [
      answer,
      values[field]
    ])
  )
})

export const validation = pageValidation({
  fields,
  checks,
  fromPayload,
  fromAnswers,
  toAnswers
})
