import { obligationByName } from '../model/obligations/manifest.js'
import { ancestorChain } from '../model/obligations/manifest-graph.js'
import { instanceComplete } from '../model/obligations/instance-complete.js'
import { fulfilmentIndexInstance } from './fulfilment-id.js'
import { fulfilmentRegistry } from './fulfilment-registry.js'

const collectionNameOf = (collectionPath) =>
  collectionPath.findLast((segment) => typeof segment === 'string')

const entryFulfilmentIndex = (group, collectionPath, index) =>
  fulfilmentIndexInstance(
    collectionPath,
    index,
    [...ancestorChain(group), group].map(({ id }) =>
      fulfilmentRegistry.groupDescriptorOf(id)
    )
  )

const evaluatorStateOf = (evaluation) => ({
  obligations: evaluation.obligations,
  fulfilments: evaluation.fulfilments
})

/**
 * Per-instance completeness for the collection entry at `collectionPath[index]`.
 * True iff the evaluator finds no unsatisfied mandatory concern anywhere
 * beneath the instance.
 *
 * @param {object} evaluation - the request-level evaluator result.
 * @param {Array<string|number>} collectionPath - a collection path.
 * @param {number} index - positional entry index within that collection.
 * @returns {boolean}
 */
export const entryComplete = (evaluation, collectionPath, index) => {
  const group = obligationByName(collectionNameOf(collectionPath))
  if (!group) {
    return true
  }
  return instanceComplete(
    group,
    entryFulfilmentIndex(group, collectionPath, index),
    evaluatorStateOf(evaluation)
  )
}
