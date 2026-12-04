import { isBlank } from '../../../../../../../lib/answered.js'
import { copyFor } from '../../../../../../../shared/copy.js'
import { linesOf } from '../../../../../../../shared/consignment-details-page/lines.js'
import { speciesSentenceName } from '../../../../../../../shared/commodity-search-page/species-label.js'
import { speciesIsIdentified } from '../../commodities/identified-species.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'

const copy = copyFor({ en, cy })

const KEY_PREFIX = 'species:'

const speciesErrorKey = (lineIndex) => `${KEY_PREFIX}${lineIndex}`

export const speciesBlockAnchor = (lineIndex) => `species-block-${lineIndex}`

/** The in-page target for a per-species error key, or undefined for any other key. */
export const speciesBlockHref = (key) =>
  key.startsWith(KEY_PREFIX)
    ? `#${speciesBlockAnchor(key.slice(KEY_PREFIX.length))}`
    : undefined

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
