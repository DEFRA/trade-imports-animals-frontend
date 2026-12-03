import { copyFor } from '../../../../../../../shared/copy.js'
import { arrivalDetailsCardOf } from '../../../../../../../shared/review-page/cards/arrival-details.js'
import { documentCardsOf } from '../../../../../../../shared/review-page/cards/documents.js'
import { mainImportReasonCardOf } from '../../../../../../../shared/review-page/cards/main-import-reason.js'
import { originOfImportCardOf } from '../../../../../../../shared/review-page/cards/origin-of-import.js'
import { transportDetailsCardOf } from '../../../../../../../shared/review-page/cards/transport-details.js'
import { documentsPage } from '../../documents/page.js'
import { copy as documentsEn } from '../../documents/copy/copy.en.js'
import { copy as documentsCy } from '../../documents/copy/copy.cy.js'
import { importReasonPage } from '../../import-reason/page.js'
import { originPage } from '../../origin/page.js'
import {
  portOfEntryPage,
  transitCountriesPage,
  transportersPage
} from '../../transport/page.js'
import { copy as transportEn } from '../../transport/copy/copy.en.js'
import { copy as transportCy } from '../../transport/copy/copy.cy.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'
import { additionalDetailsCard } from './cards/additional-details.js'
import { commodityCards } from './cards/commodity-cards.js'
import { commodityDetailsCard } from './cards/commodity-details.js'
import { consignmentAddressesCard } from './cards/consignment-addresses.js'
import { whatAreYouImportingCard } from './cards/what-are-you-importing.js'

const copy = copyFor({ en, cy })

const originOfImportCard = originOfImportCardOf({ copy, originPage })
const mainImportReasonCard = mainImportReasonCardOf({ copy, importReasonPage })
const arrivalDetailsCard = arrivalDetailsCardOf({
  copy,
  transportCopy: copyFor({ en: transportEn, cy: transportCy }),
  portOfEntryPage,
  transitCountriesPage
})
const transportDetailsCard = transportDetailsCardOf({ copy, transportersPage })
const documentCards = documentCardsOf({
  copy,
  documentsCopy: copyFor({ en: documentsEn, cy: documentsCy }),
  documentsPage
})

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
