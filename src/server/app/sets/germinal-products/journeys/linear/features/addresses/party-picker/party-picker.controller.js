import { partyPickerController } from '../../../../../../../shared/consignment-addresses/party-picker/party-picker-controller.js'
import { addressesPage } from '../page.js'
import { fulfilmentIdForParty, PARTIES } from '../parties.js'

export const { routes } = partyPickerController({
  page: addressesPage,
  parties: PARTIES,
  journeyType: 'gbn-ag-germinal-products',
  fulfilmentIdForParty
})
