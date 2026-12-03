import { copyFor } from '../../../../../../../shared/copy.js'
import { portOfEntryController } from '../../../../../../../shared/transport-pages/port-of-entry/controller.js'
import { portOfEntryPage as page } from '../page.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'

export const { meta, routes } = portOfEntryController({
  page,
  copy: copyFor({ en, cy }).portOfEntry
})
