import { copyFor } from '../../../../../../../shared/copy.js'
import { summaryRowsBuilder } from '../../../../../../../shared/notification-actions/summary.js'
import { groupedTotalOfLines } from '../../commodities/lines.js'
import { commoditySummaryLabel } from '../../commodities/view-model/selected-commodity-rows.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'

export const deleteSummaryRows = summaryRowsBuilder({
  copy: copyFor({ en, cy }),
  commodityLabelOf: commoditySummaryLabel,
  numberTotalOf: (lines) =>
    groupedTotalOfLines(lines, 'numberOfAnimalsQuantity')
})
