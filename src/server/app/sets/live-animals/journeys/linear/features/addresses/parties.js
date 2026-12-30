import { copyFor } from '../../../../../../shared/copy.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

const partyCopy = copyFor({ en, cy }).parties

export const PARTIES = [
  {
    id: 'placeOfOrigin',
    addressBookRole: 'PLACE_OF_ORIGIN',
    isReceivingParty: false,
    slug: 'place-of-origin/select',
    editSlug: 'place-of-origin/edit',
    ...partyCopy.placeOfOrigin
  },
  {
    id: 'consignor',
    addressBookRole: 'CONSIGNOR',
    isReceivingParty: false,
    slug: 'consignors/select',
    editSlug: 'consignors/edit',
    ...partyCopy.consignor
  },
  {
    id: 'consignee',
    addressBookRole: 'CONSIGNEE',
    isReceivingParty: true,
    slug: 'consignees/select',
    editSlug: 'consignees/edit',
    ...partyCopy.consignee
  },
  {
    id: 'importer',
    addressBookRole: 'IMPORTER',
    isReceivingParty: true,
    slug: 'importers/select',
    editSlug: 'importers/edit',
    ...partyCopy.importer
  },
  {
    id: 'placeOfDestination',
    addressBookRole: 'PLACE_OF_DESTINATION',
    isReceivingParty: true,
    slug: 'destinations/select',
    editSlug: 'destinations/edit',
    ...partyCopy.placeOfDestination
  }
]

export const partyOf = (id) => PARTIES.find((party) => party.id === id)
