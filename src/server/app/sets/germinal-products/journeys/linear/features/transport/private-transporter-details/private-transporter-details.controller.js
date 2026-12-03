import { copyFor } from '../../../../../../../shared/copy.js'
import { privateTransporterDetailsController } from '../../../../../../../shared/transport-pages/private-transporter-details/controller.js'
import {
  privateTransporterDetailsPage as page,
  transporterAddPage,
  transportersPage
} from '../page.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'

export const { routes } = privateTransporterDetailsController({
  page,
  transportersPage,
  transporterAddPage,
  copy: copyFor({ en, cy }).privateTransporterDetails
})
