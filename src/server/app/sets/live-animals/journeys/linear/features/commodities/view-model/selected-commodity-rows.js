import * as commodities from '../../../../../services/commodities/index.js'
import {
  buildSelectedCommodityRows,
  commoditySummaryLabelOf
} from '../../../../../../../shared/consignment-details-page/view-model/selected-commodity-rows.js'

export const buildLiveAnimalsCommodityRows = (lines) =>
  buildSelectedCommodityRows(lines, commodities.listsSpeciesIndividually)

export const commoditySummaryLabel = (lines) =>
  commoditySummaryLabelOf(commodities, lines)
