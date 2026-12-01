import { copyFor } from '../../../../../../../shared/copy.js'
import { consignmentDetailsPageController } from '../../../../../../../shared/consignment-details-page/controller.js'
import { listsSpeciesIndividually } from '../../../../../services/commodities/index.js'
import { consignmentDetailsPage as page } from '../page.js'
import {
  commodityQuestionHref,
  commodityQuestionPath
} from '../commodity-question-detour.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'
import { lineQuestions } from './fields.js'
import { countDropIssues } from './validation/count-drop.js'

const localisedCopy = copyFor({ en, cy })

export const { meta, routes } = consignmentDetailsPageController({
  page,
  copy: localisedCopy.consignmentDetails,
  selectedCommoditiesCopy: localisedCopy.selectedCommodities,
  lineQuestions,
  furtherCheck: ({ request, lines, values }) =>
    countDropIssues(request, lines, values),
  listsSpeciesIndividually,
  detour: { commodityQuestionHref, commodityQuestionPath }
})
