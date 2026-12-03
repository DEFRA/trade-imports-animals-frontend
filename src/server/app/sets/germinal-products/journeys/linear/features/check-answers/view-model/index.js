import { copyFor } from '../../../../../../../shared/copy.js'
import { mainImportReasonCardOf } from '../../../../../../../shared/review-page/cards/main-import-reason.js'
import { originOfImportCardOf } from '../../../../../../../shared/review-page/cards/origin-of-import.js'
import { importReasonPage } from '../../import-reason/page.js'
import { originPage } from '../../origin/page.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'
import { commodityCards } from './cards/commodity-cards.js'
import { commodityDetailsCard } from './cards/commodity-details.js'
import { consignmentAddressesCard } from './cards/consignment-addresses.js'
import { whatAreYouImportingCard } from './cards/what-are-you-importing.js'

const copy = copyFor({ en, cy })

const originOfImportCard = originOfImportCardOf({ copy, originPage })
const mainImportReasonCard = mainImportReasonCardOf({ copy, importReasonPage })

export const buildSections = async ({
  answers,
  scope,
  evaluation,
  journeyId,
  changeLinkTrail,
  readOnly,
  parties
}) => {
  const context = { journeyId, changeLinkTrail, answers, readOnly }
  return [
    {
      anchor: 'about-the-consignment',
      heading: copy.sections.aboutTheConsignment,
      cards: [
        await originOfImportCard(context),
        whatAreYouImportingCard({ ...context, evaluation }),
        await mainImportReasonCard({ ...context, scope })
      ]
    },
    {
      anchor: 'description-of-the-goods',
      heading: copy.sections.descriptionOfTheGoods,
      cards: [
        commodityDetailsCard(context),
        ...commodityCards({ ...context, evaluation })
      ]
    },
    {
      anchor: 'consignment-addresses',
      heading: copy.sections.addresses,
      cards: [consignmentAddressesCard({ ...context, parties })]
    }
  ]
}
