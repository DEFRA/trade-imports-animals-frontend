import { copyFor } from '../../../../../../../shared/copy.js'
import { transporterAddController } from '../../../../../../../shared/transport-pages/transporter-add/controller.js'
import {
  commercialTransporterDetailsPage,
  privateTransporterDetailsPage,
  transporterAddPage as page,
  transportersPage
} from '../page.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'

export const { routes } = transporterAddController({
  page,
  transportersPage,
  commercialTransporterDetailsPage,
  privateTransporterDetailsPage,
  copy: copyFor({ en, cy }).transporterAdd
})
