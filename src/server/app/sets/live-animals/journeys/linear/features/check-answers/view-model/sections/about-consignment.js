import { copyFor } from '../../../../../../../../shared/copy.js'
import { mainImportReasonCardOf } from '../../../../../../../../shared/review-page/cards/main-import-reason.js'
import { originOfImportCardOf } from '../../../../../../../../shared/review-page/cards/origin-of-import.js'
import { importReasonPage } from '../../../import-reason/page.js'
import { originPage } from '../../../origin/page.js'
import { copy as en } from '../../copy/copy.en.js'
import { copy as cy } from '../../copy/copy.cy.js'
import { whatAreYouImportingCard } from '../cards/consignment/what-are-you-importing.js'

const copy = copyFor({ en, cy })

const originOfImportCard = originOfImportCardOf({ copy, originPage })
const mainImportReasonCard = mainImportReasonCardOf({ copy, importReasonPage })

export const aboutConsignmentSection = async ({
  journeyId,
  changeLinkTrail,
  answers,
  scope,
  evaluation,
  readOnly
}) => ({
  anchor: 'about-the-consignment',
  heading: copy.sections.aboutTheConsignment,
  cards: [
    await originOfImportCard({
      journeyId,
      changeLinkTrail,
      answers,
      readOnly
    }),
    whatAreYouImportingCard({
      journeyId,
      changeLinkTrail,
      answers,
      evaluation,
      readOnly
    }),
    await mainImportReasonCard({
      journeyId,
      changeLinkTrail,
      answers,
      scope,
      readOnly
    })
  ]
})
