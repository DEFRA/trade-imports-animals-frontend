import { obligations } from '../../../model/obligations/manifest.js'
import { admitsValue } from '../../../model/obligations/helper-internals.js'

export const collectionCapExceeded = (invariantErrors) =>
  invariantErrors.some((error) => error.code === 'MAX_ENTRIES')

export const parentCountInvariantViolated = (
  invariantErrors,
  parentFulfilmentIndex
) =>
  parentFulfilmentIndex !== null &&
  invariantErrors.some(
    (error) => error.fulfilmentIndex === parentFulfilmentIndex
  )

// Gate shapes this helper can actually read. Anything else cannot be judged
// from metadata here, so the leaf is treated as one that could apply and the
// floor keeps biting. The permissive direction (reporting an empty collection
// satisfied) must never be reached by a shape we did not mean to admit.
const READABLE_GATE_TYPES = ['allowListed', 'allowListedPairs', 'notInUnionOf']

const gateValueAt = (metadata, state, parentFulfilmentIndex) => {
  const storedValueOf = (obligationId) =>
    state.fulfilments?.[obligationId]?.[parentFulfilmentIndex]
  return metadata.pairedObligationId
    ? [
        storedValueOf(metadata.obligationId),
        storedValueOf(metadata.pairedObligationId)
      ]
    : storedValueOf(metadata.obligationId)
}

const anyOfLeafCouldApply = (group, parentFulfilmentIndex, state) =>
  (group.requires.anyOfIds ?? []).some((leafId) => {
    const metadata = obligations().find((candidate) => candidate.id === leafId)
      ?.applyTo?.metadata
    if (
      !metadata ||
      !READABLE_GATE_TYPES.includes(metadata.gateType) ||
      metadata.gatedParentGroupId !== group.id
    ) {
      return true
    }
    return admitsValue(
      metadata,
      gateValueAt(metadata, state, parentFulfilmentIndex)
    )
  })

// Empty collection: satisfied iff no requiredAtLeastOne floor bites. A floor
// that is only an `anyOfIds` rule is vacuous under a parent none of its leaves
// could apply to.
export const emptyCollectionSatisfiesFloor = (
  collection,
  group,
  parentFulfilmentIndex,
  state
) => {
  if (!collection.requiredAtLeastOne) {
    return true
  }
  if (group?.requires?.minEntries || parentFulfilmentIndex === null) {
    return false
  }
  return !anyOfLeafCouldApply(group, parentFulfilmentIndex, state)
}
