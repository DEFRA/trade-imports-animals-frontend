import { exactTotalOf } from '../../../../../../lib/count-total.js'
import { commoditySummaryLabelOf } from '../../../../../../shared/consignment-details-page/view-model/selected-commodity-rows.js'
import { summaryRowsBuilder } from '../../../../../../shared/notification-actions/summary.js'
import * as commodities from '../../../../services/commodities/index.js'

export const commoditySummaryLabel = (lines) =>
  commoditySummaryLabelOf(commodities, lines)

/**
 * The exact total of one field across a notification's commodity lines.
 *
 * @param {Array<{ entry: object }>} lines - the notification's commodity lines.
 * @param {string} field - the line field to total, such as `quantity`.
 * @returns {string | undefined} the total, or nothing when no line has a
 * whole count in the field.
 */
export const totalOfLineField = (lines, field) =>
  exactTotalOf(lines.map(({ entry }) => entry[field]))

/**
 * The rows that identify a germinal notification on an action confirmation.
 *
 * @param {object} copy - the action's copy, holding the row labels.
 * @returns {Function} `(journey, answers, evaluation) => Promise<object[]>`.
 */
export const germinalSummaryRowsFor = (copy) =>
  summaryRowsBuilder({
    copy,
    commodityLabelOf: commoditySummaryLabel,
    numberTotalOf: (lines) => totalOfLineField(lines, 'quantity')
  })
