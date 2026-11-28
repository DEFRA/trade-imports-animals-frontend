import {
  DRAFT,
  AMEND,
  SUBMITTED
} from '../../../../../engine/persistence/records.js'
import { copiesBySourceAndKey, journeys } from '../store/state.js'
import { assertConcurrencyToken } from '../store/concurrency.js'
import { mintReferenceNumber } from '../reference-number.js'
import { marshal } from '../marshal/document.js'

export const create = async () => {
  const document = {
    id: mintReferenceNumber(),
    status: DRAFT,
    createdAt: new Date().toISOString(),
    submittedAt: null,
    fulfilment: [],
    answersDifferFromSubmitted: false
  }
  journeys().set(document.id, document)
  return structuredClone(marshal(document))
}

export const copy = async (journeyId, concurrencyToken, _actor) => {
  const inSet = journeys()
  const source = inSet.get(journeyId)
  if (!source) {
    throw new Error(`Unknown journey "${journeyId}"`)
  }
  if (
    source.status !== DRAFT &&
    source.status !== SUBMITTED &&
    source.status !== AMEND
  ) {
    throw new Error(`Journey "${journeyId}" is ${source.status} — cannot copy`)
  }
  assertConcurrencyToken(source, concurrencyToken, 'copy-notification')

  const copies = copiesBySourceAndKey()
  const dedupeKey = `${journeyId}\u0000${concurrencyToken}`
  const existingCopyId = copies.get(dedupeKey)
  if (existingCopyId) {
    return structuredClone(marshal(inSet.get(existingCopyId)))
  }

  const submittedFulfilment =
    source.status === AMEND
      ? source.submittedSnapshot.fulfilment
      : source.fulfilment
  const document = {
    id: mintReferenceNumber(),
    status: DRAFT,
    createdAt: new Date().toISOString(),
    submittedAt: null,
    fulfilment: structuredClone(submittedFulfilment),
    answersDifferFromSubmitted: false
  }
  inSet.set(document.id, document)
  copies.set(dedupeKey, document.id)
  return structuredClone(marshal(document))
}
