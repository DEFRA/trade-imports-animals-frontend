import { compose, pageValidation } from '../../../lib/validate/index.js'
import * as countries from '../../../services/countries/index.js'

export const MAX_TRANSITED_COUNTRIES = 12

export const COUNTRY_FIELD = 'transitedCountry'

export const TRANSIT_REFUSAL = Object.freeze({
  nothingChosen: 'nothing-chosen',
  notOnList: 'not-on-the-list',
  noLongerAvailable: 'no-longer-available',
  alreadyAdded: 'already-added',
  maxCountries: 'max-countries'
})

export const isUsersOwnInputRefusal = (reason) =>
  reason === TRANSIT_REFUSAL.nothingChosen ||
  reason === TRANSIT_REFUSAL.alreadyAdded

export const offeredCodesOf = (options) =>
  new Set(options.map(({ value }) => value))

export const partitionByOffered = (codes, offered) => ({
  offered: codes.filter((code) => offered.has(code)),
  notOffered: codes.filter((code) => !offered.has(code))
})

export const loadOfferedCodes = async () =>
  offeredCodesOf(await countries.countryAndSubdivisionOptionsNamedWithCountry())

const listRefusal = async (codes, { stored = false } = {}) => {
  const offered = await loadOfferedCodes()
  const { notOffered } = partitionByOffered(codes, offered)
  if (notOffered.length > 0) {
    return {
      reason: stored
        ? TRANSIT_REFUSAL.noLongerAvailable
        : TRANSIT_REFUSAL.notOnList,
      codes: notOffered
    }
  }
  if (codes.length > MAX_TRANSITED_COUNTRIES) {
    return { reason: TRANSIT_REFUSAL.maxCountries, length: codes.length }
  }
  return null
}

/**
 * The message shown for a refused transit country, worded by a set's copy.
 * @param {object} copy - the set's `transitCountries` copy.
 * @param {string} reason - a `TRANSIT_REFUSAL` value.
 * @param {string} [chosen] - the country code the trader chose.
 */
export const refusalMessage = async (copy, reason, chosen) => {
  const messagesNeedingNoCountryLabel = {
    [TRANSIT_REFUSAL.nothingChosen]: copy.errors.chooseCountry,
    [TRANSIT_REFUSAL.notOnList]: copy.errors.fromList,
    [TRANSIT_REFUSAL.noLongerAvailable]: copy.errors.someNoLongerAvailable,
    [TRANSIT_REFUSAL.maxCountries]: copy.errors.maxCountries(
      MAX_TRANSITED_COUNTRIES
    )
  }
  return reason === TRANSIT_REFUSAL.alreadyAdded
    ? copy.errors.alreadyAdded(await countries.countryDisplayLabel(chosen))
    : messagesNeedingNoCountryLabel[reason]
}

const listChecks = async (copy, refusal) =>
  refusal
    ? {
        errors: {
          [COUNTRY_FIELD]: await refusalMessage(copy, refusal.reason)
        },
        refusal
      }
    : { errors: {} }

const selectedFrom = (payload) => [
  ...new Set(
    [payload.transitedCountries ?? []].flat().filter((code) => code !== '')
  )
]

/**
 * The transit countries page's validation, worded by a set's copy.
 * @param {object} copy - the set's `transitCountries` copy.
 */
export const transitCountriesValidation = (copy) =>
  pageValidation({
    fields: () => compose(),
    checks: async (values, { stored }) =>
      listChecks(
        copy,
        await listRefusal(values.transitedCountries, { stored })
      ),
    fromPayload: (payload) => ({
      transitedCountries: selectedFrom(payload)
    }),
    fromAnswers: (answers) => ({
      transitedCountries: [answers.transitedCountries ?? []].flat()
    }),
    blanks: () => []
  })
