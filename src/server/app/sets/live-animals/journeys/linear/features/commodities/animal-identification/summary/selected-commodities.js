import { exactTotalOf } from '../../../../../../../../lib/count-total.js'
import { buildSelectedCommodityRows } from '../../view-model/selected-commodity-rows.js'

export const buildSelectedCommodities = (lines) =>
  buildSelectedCommodityRows(lines).map(
    ({ code, labels, lines: rowLines }) => ({
      code,
      labels,
      count:
        exactTotalOf(
          rowLines.map(({ entry }) => entry.numberOfAnimalsQuantity)
        ) ?? ''
    })
  )
