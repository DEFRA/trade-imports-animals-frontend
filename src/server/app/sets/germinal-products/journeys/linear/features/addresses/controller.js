import { copyFor } from '../../../../../../shared/copy.js'
import { consignmentAddressesPageController } from '../../../../../../shared/consignment-addresses/page-controller.js'
import { addressesPage as page } from './page.js'
import { PARTIES } from './parties.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

export const { meta, routes } = consignmentAddressesPageController({
  page,
  copy: copyFor({ en, cy }).page,
  parties: PARTIES,
  offersRemove: true
})
