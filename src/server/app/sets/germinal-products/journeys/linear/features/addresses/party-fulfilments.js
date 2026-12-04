export const buildPartyFulfilments = (addressesBindings, partyOf) => {
  const partyByFulfilmentId = new Map()

  for (const binding of addressesBindings.bindings) {
    if (binding.kind !== 'scalar') {
      throw new Error(
        `Party fulfilment mapping only supports scalar bindings; ${binding.field} is ${binding.kind}`
      )
    }
    const party = partyOf(binding.field)
    if (party) {
      partyByFulfilmentId.set(binding.obligation.id, party)
    }
  }

  const partyForFulfilmentId = (fulfilmentId) =>
    partyByFulfilmentId.get(fulfilmentId)

  const fulfilmentIdForParty = (party) => {
    for (const [fulfilmentId, mappedParty] of partyByFulfilmentId) {
      if (mappedParty.id === party.id) {
        return fulfilmentId
      }
    }
    return undefined
  }

  return { partyForFulfilmentId, fulfilmentIdForParty }
}
