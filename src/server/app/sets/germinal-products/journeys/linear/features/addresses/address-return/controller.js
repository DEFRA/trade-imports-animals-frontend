import { addressReturnController } from '../../../../../../../shared/consignment-addresses/address-return/address-return-controller.js'
import { addressesPage } from '../page.js'
import { partyForFulfilmentId } from '../parties.js'

export const { routes } = addressReturnController({
  page: addressesPage,
  partyForFulfilmentId
})
