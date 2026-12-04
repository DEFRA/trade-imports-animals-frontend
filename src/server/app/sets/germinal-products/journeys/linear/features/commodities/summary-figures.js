import { exactTotalOf } from '../../../../../../lib/count-total.js'
import { isBlank } from '../../../../../../lib/answered.js'
import { sharedCopy } from '../../../../../../shared/kit.js'
import { linesOf } from '../../../../../../shared/consignment-details-page/lines.js'
import { commoditySummaryLabelOf } from '../../../../../../shared/consignment-details-page/view-model/selected-commodity-rows.js'
import * as countries from '../../../../../../services/countries/index.js'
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

const summaryRow = (key, value) => ({
  key: { text: key },
  value: { text: isBlank(value) ? sharedCopy.notApplicable : String(value) }
})

/**
 * The rows that identify a germinal notification on an action confirmation.
 *
 * @param {object} copy - the action's copy, holding the row labels.
 * @returns {Function} `(journey, answers, evaluation) => Promise<object[]>`,
 * the Reference number, Commodity, Number and Origin rows.
 */
export const germinalSummaryRowsFor =
  (copy) => async (journey, answers, evaluation) => {
    const lines = linesOf(answers, evaluation)
    const origin = await countries.countryDisplayLabel(answers.countryOfOrigin)

    return [
      summaryRow(copy.referenceNumberLabel, journey.journeyId),
      summaryRow(copy.commodityLabel, commoditySummaryLabel(lines)),
      summaryRow(copy.numberLabel, totalOfLineField(lines, 'quantity')),
      summaryRow(copy.originLabel, origin)
    ]
  }
