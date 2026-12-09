import { isBlank } from '../../../../../../../lib/answered.js'
import { identifiedCommodityCodes } from '../../../../../services/commodities/index.js'
import { linesOf } from '../lines.js'
import { scopedFields } from './identifier/fields.js'
import { unitsForCommodityLine } from './units-for-commodity-line.js'

const lineHasBlankAskedIdentifier = (answers, evaluation, { entry, index }) => {
  const askedIds = scopedFields(
    entry.commodityCode,
    entry.speciesLatinName
  ).map(({ id }) => id)
  return unitsForCommodityLine(answers, evaluation, index).some((unit) =>
    askedIds.some((id) => isBlank(unit[id]))
  )
}

export const anyAskedIdentifierIsBlank = (answers, evaluation) =>
  linesOf(answers, evaluation)
    .filter(({ entry }) =>
      identifiedCommodityCodes().includes(entry.commodityCode)
    )
    .some((line) => lineHasBlankAskedIdentifier(answers, evaluation, line))
