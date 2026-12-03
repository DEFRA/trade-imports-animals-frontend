import { copyFor } from '../../../../../../../shared/copy.js'
import { transportersController } from '../../../../../../../shared/transport-pages/transporters/controller.js'
import { transporterAddPage, transportersPage as page } from '../page.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'

export const { meta, routes } = transportersController({
  page,
  transporterAddPage,
  copy: copyFor({ en, cy }).transporters
})
