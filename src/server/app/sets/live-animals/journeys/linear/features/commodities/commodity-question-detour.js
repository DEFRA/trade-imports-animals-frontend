import { commodityQuestionDetour } from '../../../../../../shared/consignment-details-page/detour.js'
import {
  animalIdentificationPage,
  commoditiesPage,
  consignmentDetailsPage
} from './page.js'

export const {
  commodityQuestionPath,
  commodityQuestionHref,
  commodityQuestionReturn
} = commodityQuestionDetour({
  commoditiesPage,
  openerPages: [consignmentDetailsPage, animalIdentificationPage]
})
