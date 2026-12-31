import { copyFor } from '../../../../../../../shared/copy.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'
import { additionalDetailsCard } from './cards/additional-details.js'
import { arrivalDetailsCard } from './cards/arrival-details.js'
import { commodityCards } from './cards/commodity-cards.js'
import { commodityDetailsCard } from './cards/commodity-details.js'
import { consignmentAddressesCard } from './cards/consignment-addresses.js'
import { documentCards } from './cards/documents.js'
import { mainImportReasonCard } from './cards/main-import-reason.js'
import { originOfImportCard } from './cards/origin-of-import.js'
import { transportDetailsCard } from './cards/transport-details.js'
import { whatAreYouImportingCard } from './cards/what-are-you-importing.js'

const copy = copyFor({ en, cy })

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
        ...commodityCards({ ...context, evaluation }),
        additionalDetailsCard(context)
      ]
    },
    {
      anchor: 'transport-and-arrival',
      heading: copy.sections.transportAndArrival,
      cards: [
        await arrivalDetailsCard({ ...context, scope }),
        transportDetailsCard({ ...context, scope })
      ]
    },
    {
      anchor: 'documents-section',
      heading: copy.sections.documents,
      cards: documentCards({ ...context, evaluation })
    },
    {
      anchor: 'consignment-addresses',
      heading: copy.sections.addresses,
      cards: [consignmentAddressesCard({ ...context, parties })]
    }
  ]
}
