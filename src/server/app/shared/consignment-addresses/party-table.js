const PARTY_IDENTITIES = [
  {
    id: 'placeOfOrigin',
    addressBookRole: 'PLACE_OF_ORIGIN',
    slug: 'place-of-origin/select',
    editSlug: 'place-of-origin/edit'
  },
  {
    id: 'consignor',
    addressBookRole: 'CONSIGNOR',
    slug: 'consignors/select',
    editSlug: 'consignors/edit'
  },
  {
    id: 'consignee',
    addressBookRole: 'CONSIGNEE',
    slug: 'consignees/select',
    editSlug: 'consignees/edit'
  },
  {
    id: 'importer',
    addressBookRole: 'IMPORTER',
    slug: 'importers/select',
    editSlug: 'importers/edit'
  },
  {
    id: 'placeOfDestination',
    addressBookRole: 'PLACE_OF_DESTINATION',
    slug: 'destinations/select',
    editSlug: 'destinations/edit'
  }
]

export const buildPartyTable = (partyCopy) => {
  const parties = PARTY_IDENTITIES.map((identity) => ({
    ...identity,
    ...partyCopy[identity.id]
  }))
  return {
    parties,
    partyOf: (partyId) => parties.find((party) => party.id === partyId)
  }
}
