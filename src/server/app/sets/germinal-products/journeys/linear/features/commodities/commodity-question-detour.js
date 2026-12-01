import { commodityQuestionDetour } from '../../../../../../shared/consignment-details-page/detour.js'
import {
  commoditiesPage,
  consignmentDetailsPage,
  identificationPage
} from './page.js'

export const {
  commodityQuestionPath,
  commodityQuestionHref,
  commodityQuestionReturn
} = commodityQuestionDetour({
  commoditiesPage,
  openerPages: [consignmentDetailsPage, identificationPage]
})
