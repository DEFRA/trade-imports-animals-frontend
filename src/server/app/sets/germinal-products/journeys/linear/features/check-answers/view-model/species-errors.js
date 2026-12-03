import { isBlank } from '../../../../../../../lib/answered.js'
import { copyFor } from '../../../../../../../shared/copy.js'
import { linesOf } from '../../../../../../../shared/consignment-details-page/lines.js'
import { speciesSentenceName } from '../../../../../../../shared/commodity-search-page/species-label.js'
import { speciesErrorKey } from '../../../../../../../shared/review-page/card-errors.js'
import { speciesIsIdentified } from '../../commodities/identified-species.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'

const copy = copyFor({ en, cy })

const messageFor = ({ entry }) => {
  const name = speciesSentenceName(entry)
  if (isBlank(entry.quantity)) {
    return copy.errors.species.noQuantity(name)
  }
  return speciesIsIdentified(entry)
    ? undefined
    : copy.errors.species.noIdentifier(name)
}

/**
 * The species the notification still owes a quantity or an identifier for.
 *
 * @param {object} answers - the nested answer POJO.
 * @param {object} evaluation - the request-level evaluator result.
 * @returns {object} map of per-species key to message, in line order. Empty
 * means no species is short.
 */
export const speciesErrors = (answers, evaluation) =>
  Object.fromEntries(
    linesOf(answers, evaluation)
      .map((line) => [speciesErrorKey(line.index), messageFor(line)])
      .filter(([, message]) => message)
  )
