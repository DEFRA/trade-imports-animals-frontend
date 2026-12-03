import * as countries from '../../services/countries/index.js'
import { isBlank } from '../../lib/answered.js'
import { copyFor } from '../copy.js'
import { copy as en } from '../copy.en.js'
import { copy as cy } from '../copy.cy.js'
import { linesOf } from '../consignment-details-page/lines.js'

const sharedCopy = copyFor({ en, cy })

const row = (key, value) => ({
  key: { text: key },
  value: { text: isBlank(value) ? sharedCopy.notApplicable : String(value) }
})

/**
 * The rows that identify a notification on an action's confirmation page.
 *
 * @param {object} binding
 * @param {object} binding.copy - the set's copy for the page: the four row
 * labels `referenceNumberLabel`, `commodityLabel`, `numberLabel` and
 * `originLabel`.
 * @param {Function} binding.commodityLabelOf - `(lines) => string`, the
 * commodities as the set names them.
 * @param {Function} binding.numberTotalOf - `(lines) => string | undefined`,
 * the notification's total quantity.
 * @returns {Function} `(journey, answers, evaluation) => Promise<object[]>`,
 * the Reference number, Commodity, Number and Origin rows.
 */
export const summaryRowsBuilder =
  ({ copy, commodityLabelOf, numberTotalOf }) =>
  async (journey, answers, evaluation) => {
    const lines = linesOf(answers, evaluation)
    const origin = await countries.countryDisplayLabel(answers.countryOfOrigin)

    return [
      row(copy.referenceNumberLabel, journey.journeyId),
      row(copy.commodityLabel, commodityLabelOf(lines)),
      row(copy.numberLabel, numberTotalOf(lines)),
      row(copy.originLabel, origin)
    ]
  }
