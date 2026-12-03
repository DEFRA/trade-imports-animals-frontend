import * as certification from '../../../../../../../../services/certification-purposes/index.js'
import { copyFor } from '../../../../../../../../shared/copy.js'
import { row } from '../../../../../../../../shared/review-page/rows/summary-row.js'
import { copy as en } from '../../copy/copy.en.js'
import { copy as cy } from '../../copy/copy.cy.js'

const copy = copyFor({ en, cy })

export const additionalDetailsCard = ({ answers }) => ({
  id: 'additionalDetails',
  title: copy.cards.additionalDetails,
  rows: [
    row(
      copy.rows.certifiedFor,
      certification.certificationLabel(answers.animalsCertifiedFor) ?? ''
    )
  ]
})
