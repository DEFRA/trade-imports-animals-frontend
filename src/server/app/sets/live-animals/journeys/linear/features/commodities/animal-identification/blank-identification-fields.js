import { isBlank } from '../../../../../../../lib/answered.js'
import { linesOf } from '../lines.js'
import { scopedFields } from './identifier/fields.js'
import { unitsForCommodityLine } from './units-for-commodity-line.js'

const lineHasRecordWithBlankField = (answers, evaluation, { entry, index }) => {
  const askedFieldIds = scopedFields(
    entry.commodityCode,
    entry.speciesLatinName
  ).map(({ id }) => id)
  return unitsForCommodityLine(answers, evaluation, index).some((unit) =>
    askedFieldIds.some((id) => isBlank(unit[id]))
  )
}

export const anyIdentificationRecordHasBlankField = (answers, evaluation) =>
  linesOf(answers, evaluation).some((line) =>
    lineHasRecordWithBlankField(answers, evaluation, line)
  )
