import { totalOfAnsweredCounts } from '../../lines.js'
import { buildSelectedCommodityRows } from '../../view-model/selected-commodity-rows.js'

export const buildSelectedCommodities = (lines) =>
  buildSelectedCommodityRows(lines).map(
    ({ code, labels, lines: rowLines }) => ({
      code,
      labels,
      count:
        totalOfAnsweredCounts(
          rowLines,
          'numberOfAnimalsQuantity'
        )?.toString() ?? ''
    })
  )
