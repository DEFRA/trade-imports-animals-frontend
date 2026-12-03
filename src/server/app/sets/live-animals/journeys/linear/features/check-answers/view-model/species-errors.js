import { entryOwesNestedRecord } from '../../../../../../../bridge/collection-complete.js'
import { copyFor } from '../../../../../../../shared/copy.js'
import { hasAnimalCount } from '../../commodities/lines.js'
import { linesOf } from '../../../../../../../shared/consignment-details-page/lines.js'
import { speciesSentenceName } from '../../../../../../../shared/commodity-search-page/species-label.js'
import { speciesErrorKey } from '../../../../../../../shared/review-page/card-errors.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'

const copy = copyFor({ en, cy })

const messageFor = (line) => {
  const name = speciesSentenceName(line.entry)
  return hasAnimalCount(line)
    ? copy.errors.species.noIdentifier(name)
    : copy.errors.species.noCount(name)
}

const owesIdentifiers = ({ index }, evaluation) =>
  entryOwesNestedRecord(
    evaluation,
    ['commodityLines'],
    index,
    'animalIdentifiers'
  )

/**
 * The species the notification still owes a count or an identifier for.
 *
 * @param {object} answers - the nested answer POJO.
 * @param {object} evaluation - the request-level evaluator result.
 * @returns {object} map of per-species key to message, in line order. Empty
 * means no species is short.
 */
export const speciesErrors = (answers, evaluation) =>
  Object.fromEntries(
    linesOf(answers, evaluation)
      .filter((line) => owesIdentifiers(line, evaluation))
      .map((line) => [speciesErrorKey(line.index), messageFor(line)])
  )
