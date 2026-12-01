import { partyEditController } from '../../../../../../../shared/consignment-addresses/party-edit/party-edit-controller.js'
import { addressesPage } from '../page.js'
import { PARTIES } from '../parties.js'

export const { routes } = partyEditController({
  page: addressesPage,
  parties: PARTIES
})
