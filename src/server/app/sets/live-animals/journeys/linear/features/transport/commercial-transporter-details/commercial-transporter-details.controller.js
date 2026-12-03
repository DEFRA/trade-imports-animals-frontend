import { copyFor } from '../../../../../../../shared/copy.js'
import { commercialTransporterDetailsController } from '../../../../../../../shared/transport-pages/commercial-transporter-details/controller.js'
import {
  commercialTransporterDetailsPage as page,
  transporterAddPage,
  transportersPage
} from '../page.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'

const bundle = copyFor({ en, cy })

export const { routes } = commercialTransporterDetailsController({
  page,
  transportersPage,
  transporterAddPage,
  copy: bundle.commercialTransporterDetails,
  guidance: bundle.transporters.guidance
})
