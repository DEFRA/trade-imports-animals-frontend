import { totalAnimalCount } from '../../lines.js'
import { buildLiveAnimalsCommodityRows } from '../../view-model/selected-commodity-rows.js'

export const buildSelectedCommodities = (lines) =>
  buildLiveAnimalsCommodityRows(lines).map(
    ({ code, labels, lines: rowLines }) => ({
      code,
      labels,
      animals: totalAnimalCount(rowLines)?.toString() ?? ''
    })
  )
