import { appliesForGateValue } from '../../../../../../../bridge/applicability.js'
import { toArray } from '../../../../../../../shared/review-page/rows/value-text.js'

export const anyLineApplies = (answers, name) =>
  toArray(answers.commodityLines).some((line) =>
    appliesForGateValue(name, line?.commodityCode)
  )

export const transitedCountriesApplies = (_answers, scope) =>
  scope.has('transitedCountries')

export const unweanedApplies = (answers) =>
  anyLineApplies(answers, 'containsUnweanedAnimals')

export const cphApplies = (answers) =>
  anyLineApplies(answers, 'countyParishHoldingCph')

export const packagesApply = (commodityCode) =>
  appliesForGateValue('numberOfPackages', commodityCode)
