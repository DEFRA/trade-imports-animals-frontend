import * as state from '../../../../../../engine/index.js'
import { isBlank } from '../../../../../../lib/answered.js'
import { exactTotalOf } from '../../../../../../lib/count-total.js'
import { identifiedCommodityCodes } from '../../../../services/commodities/index.js'
import { withThousandsSeparators } from './copy/thousands-separators.js'

export const linesOf = (answers, evaluation) =>
  state.collectionView(answers, ['commodityLines'], evaluation)

export const hasAnyCommodityLine = (answers, evaluation) =>
  linesOf(answers, evaluation).length > 0

export const hasAnimalCount = ({ entry }) =>
  !isBlank(entry.numberOfAnimalsQuantity)

/**
 * The exact total of the counts given, grouped in thousands.
 *
 * @param {Array<string | number | undefined>} counts - typed counts or counts
 * saved as numbers.
 * @returns {string | undefined} the grouped total, or nothing when no count
 * is a whole number.
 */
export const groupedTotalOf = (counts) => {
  const total = exactTotalOf(counts)
  return total === undefined
    ? undefined
    : withThousandsSeparators(BigInt(total))
}

export const groupedTotalOfLines = (lines, field) =>
  groupedTotalOf(lines.map(({ entry }) => entry[field]))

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
