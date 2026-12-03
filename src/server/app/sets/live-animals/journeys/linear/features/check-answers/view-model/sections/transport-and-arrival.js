import { copyFor } from '../../../../../../../../shared/copy.js'
import { arrivalDetailsCardOf } from '../../../../../../../../shared/review-page/cards/arrival-details.js'
import { transportDetailsCardOf } from '../../../../../../../../shared/review-page/cards/transport-details.js'
import { copy as en } from '../../copy/copy.en.js'
import { copy as cy } from '../../copy/copy.cy.js'
import { copy as transportEn } from '../../../transport/copy/copy.en.js'
import { copy as transportCy } from '../../../transport/copy/copy.cy.js'
import {
  portOfEntryPage,
  transitCountriesPage,
  transportersPage
} from '../../../transport/page.js'

const copy = copyFor({ en, cy })

const arrivalDetailsCard = arrivalDetailsCardOf({
  copy,
  transportCopy: copyFor({ en: transportEn, cy: transportCy }),
  portOfEntryPage,
  transitCountriesPage
})
const transportDetailsCard = transportDetailsCardOf({
  copy,
  transportersPage
})

export const transportAndArrivalSection = async ({
  journeyId,
  changeLinkTrail,
  answers,
  scope,
  readOnly
}) => ({
  anchor: 'transport-and-arrival',
  heading: copy.sections.transportAndArrival,
  cards: [
    await arrivalDetailsCard({
      journeyId,
      changeLinkTrail,
      answers,
      scope,
      readOnly
    }),
    transportDetailsCard({
      journeyId,
      changeLinkTrail,
      answers,
      scope,
      readOnly
    })
  ]
})
