import * as addressBook from '../../../../../../../services/address-book/index.js'
import { answerForInlineParty } from '../party-inline.js'

export const chosenPartyFor = async (orgId, selectedId, role) => {
  if (!selectedId) {
    return undefined
  }
  const record = await addressBook.party(orgId, selectedId)
  return record && !record.deleted && addressBook.offeredForRole(record, role)
    ? record
    : undefined
}

export const answerFor = (_party, chosen) => answerForInlineParty(chosen)
