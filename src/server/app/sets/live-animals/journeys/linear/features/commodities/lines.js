import { isBlank } from '../../../../../../lib/answered.js'
import { exactTotalOf } from '../../../../../../lib/count-total.js'
import { linesOf } from '../../../../../../shared/consignment-details-page/lines.js'
import { identifiedCommodityCodes } from '../../../../services/commodities/index.js'
import { withThousandsSeparators } from './copy/thousands-separators.js'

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
