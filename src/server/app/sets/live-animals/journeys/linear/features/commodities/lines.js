import * as state from '../../../../../../engine/index.js'
import { isBlank } from '../../../../../../lib/answered.js'
import { identifiedCommodityCodes } from '../../../../services/commodities/index.js'

export const linesOf = (answers, evaluation) =>
  state.collectionView(answers, ['commodityLines'], evaluation)

export const hasAnyCommodityLine = (answers, evaluation) =>
  linesOf(answers, evaluation).length > 0

export const hasAnimalCount = ({ entry }) =>
  !isBlank(entry.numberOfAnimalsQuantity)

const countOf = (value) => {
  const count = Number(value.toString().trim())
  return Number.isFinite(count) ? count : 0
}

export const totalOfAnsweredCounts = (lines, field) => {
  const counts = lines
    .map(({ entry }) => entry[field])
    .filter((value) => !isBlank(value))
  return counts.length === 0
    ? undefined
    : counts.reduce((total, value) => total + countOf(value), 0)
}

export const everyIdentifyingLineHasAnimalCount = (answers, evaluation) =>
  linesOf(answers, evaluation)
    .filter(({ entry }) =>
      identifiedCommodityCodes().includes(entry.commodityCode)
    )
    .every(hasAnimalCount)

export const commodityCodesOf = (lines) => [
  ...new Set(lines.map(({ entry }) => entry.commodityCode))
]

export const linesOfCode = (lines, code) =>
  lines.filter(({ entry }) => entry.commodityCode === code)

export const holdsCode = (entries, commodityCode) =>
  entries.some((entry) => entry.commodityCode === commodityCode)

export const entriesNotOfCode = (entries, code) =>
  entries.filter((entry) => entry.commodityCode !== code)
