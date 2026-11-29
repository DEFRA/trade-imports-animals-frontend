import * as countries from '../../../../../../../services/countries/index.js'
import { isBlank } from '../../../../../../../lib/answered.js'
import { copyFor } from '../../../../../../../shared/copy.js'
import { copy as sharedEn } from '../../../../../../../shared/copy.en.js'
import { copy as sharedCy } from '../../../../../../../shared/copy.cy.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'
import { linesOf, totalAnimalCount } from '../../commodities/lines.js'
import { commoditySummaryLabel } from '../../commodities/view-model/selected-commodity-rows.js'

const copy = copyFor({ en, cy })
const sharedCopy = copyFor({ en: sharedEn, cy: sharedCy })

const row = (key, value) => ({
  key: { text: key },
  value: { text: isBlank(value) ? sharedCopy.notApplicable : String(value) }
})

/**
 * The delete confirmation page's summary rows: the notification's reference
 * number, commodity, number of animals and country of origin, each reading
 * "Not applicable" where the notification carries no value.
 *
 * @param {object} journey - the notification, for its id.
 * @param {object} answers - the notification's answers.
 * @param {object} evaluation - the obligations evaluation the answers were
 * read with.
 * @returns {Promise<object[]>} the four summary rows, in order.
 */
export const deleteSummaryRows = async (journey, answers, evaluation) => {
  const lines = linesOf(answers, evaluation)
  const origin = await countries.countryDisplayLabel(answers.countryOfOrigin)

  return [
    row(copy.referenceNumberLabel, journey.journeyId),
    row(copy.commodityLabel, commoditySummaryLabel(lines)),
    row(copy.numberLabel, totalAnimalCount(lines)),
    row(copy.originLabel, origin)
  ]
}
