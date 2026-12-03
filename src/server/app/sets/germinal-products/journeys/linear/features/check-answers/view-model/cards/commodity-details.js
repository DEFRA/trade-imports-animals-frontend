import { copyFor } from '../../../../../../../../shared/copy.js'
import {
  changeAction,
  editableActions
} from '../../../../../../../../shared/review-page/rows/change-link.js'
import { row } from '../../../../../../../../shared/review-page/rows/summary-row.js'
import { consignmentDetailsPage } from '../../../commodities/page.js'
import { copy as commoditiesEn } from '../../../commodities/copy/copy.en.js'
import { copy as commoditiesCy } from '../../../commodities/copy/copy.cy.js'
import { copy as en } from '../../copy/copy.en.js'
import { copy as cy } from '../../copy/copy.cy.js'

const copy = copyFor({ en, cy })
const { temperature } = copyFor({
  en: commoditiesEn,
  cy: commoditiesCy
}).consignmentDetails

export const commodityDetailsCard = ({
  journeyId,
  changeLinkTrail,
  answers,
  readOnly
}) => ({
  title: copy.cards.commodityDetails,
  rows: [
    {
      ...row(temperature.legend, temperature.options[answers.temperature]),
      ...editableActions({
        readOnly,
        actions: changeAction(
          { journeyId, changeLinkTrail },
          consignmentDetailsPage.slug,
          copy.hidden.temperature
        )
      })
    }
  ]
})
