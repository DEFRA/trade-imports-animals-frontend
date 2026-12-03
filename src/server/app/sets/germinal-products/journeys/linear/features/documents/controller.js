import { copyFor } from '../../../../../../shared/copy.js'
import { documentsPageController } from '../../../../../../shared/documents-page/controller.js'
import { documents } from '../../../../obligations/index.js'
import { documentsPage as page } from './page.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

export const MAX_DOCUMENTS = documents.requires.maxEntries

export const { meta, routes } = documentsPageController({
  page,
  copy: copyFor({ en, cy }),
  maxDocuments: MAX_DOCUMENTS
})
