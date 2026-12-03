import { copyFor } from '../../../../../../../../shared/copy.js'
import { documentCardsOf } from '../../../../../../../../shared/review-page/cards/documents.js'
import { copy as en } from '../../copy/copy.en.js'
import { copy as cy } from '../../copy/copy.cy.js'
import { copy as documentsEn } from '../../../documents/copy/copy.en.js'
import { copy as documentsCy } from '../../../documents/copy/copy.cy.js'
import { documentsPage } from '../../../documents/page.js'

const copy = copyFor({ en, cy })

const documentCards = documentCardsOf({
  copy,
  documentsCopy: copyFor({ en: documentsEn, cy: documentsCy }),
  documentsPage
})

export const documentsSection = ({
  journeyId,
  changeLinkTrail,
  answers,
  evaluation,
  readOnly
}) => ({
  anchor: 'documents-section',
  heading: copy.sections.documents,
  cards: documentCards({
    journeyId,
    changeLinkTrail,
    answers,
    evaluation,
    readOnly
  })
})
