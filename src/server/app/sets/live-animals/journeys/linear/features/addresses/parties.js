import { copyFor } from '../../../../../../shared/copy.js'
import { buildPartyFulfilments } from './party-fulfilments.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'
import { evaluationBindings } from './evaluation.js'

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

const partyCopy = copyFor({ en, cy }).parties

export const PARTIES = PARTY_IDENTITIES.map((identity) => ({
  ...identity,
  ...partyCopy[identity.id]
}))

export const partyOf = (partyId) =>
  PARTIES.find((party) => party.id === partyId)

export const { partyForFulfilmentId, fulfilmentIdForParty } =
  buildPartyFulfilments(evaluationBindings, partyOf)
