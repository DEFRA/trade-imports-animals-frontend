import { addressBookCountryName } from '../../../../../../services/countries/index.js'
import { isPartyHeld } from './party-held.js'

/** The stored inline party in the shape the journey renders, or nothing when it has no name. */
export const toDisplayParty = async (party) => {
  if (!isPartyHeld(party)) {
    return undefined
  }
  const address = party.address ?? {}
  return {
    name: party.name,
    address: {
      addressLine1: address.addressLine1,
      addressLine2: address.addressLine2,
      townOrCity: address.townOrCity,
      county: address.county,
      postcode: address.postcode,
      country: await addressBookCountryName(address.countryCode),
      phone: party.phone,
      email: party.email
    }
  }
}

export const partiesFromStoredAnswers = async (parties, answers = {}) => {
  const entries = await Promise.all(
    parties.map(async ({ id: partyId }) => [
      partyId,
      await toDisplayParty(answers[partyId])
    ])
  )
  return Object.fromEntries(entries)
}
