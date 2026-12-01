import * as commodities from '../../../../../services/commodities/index.js'
import { speciesDisplayName } from '../../../../../../../shared/commodity-search-page/species-label.js'
import { buildSelectedCommodityRows } from '../../../../../../../shared/consignment-details-page/view-model/selected-commodity-rows.js'

export const buildLiveAnimalsCommodityRows = (lines) =>
  buildSelectedCommodityRows(lines, commodities.listsSpeciesIndividually)

const latinNamesOf = (lines) =>
  lines.map(({ entry }) => speciesDisplayName(entry)).join(', ')

const commodityRowLabel = ({ code, lines, perSpecies }) =>
  perSpecies
    ? lines[0].entry.speciesCommonName ||
      speciesDisplayName(lines[0].entry) ||
      code
    : (commodities.commodityNameFor(code) ?? code)

const commodityRowSummaryLabel = (row) => {
  const latinNames = latinNamesOf(row.lines)
  return latinNames
    ? `${commodityRowLabel(row)} (${latinNames})`
    : commodityRowLabel(row)
}

export const commoditySummaryLabel = (lines) =>
  buildLiveAnimalsCommodityRows(lines).map(commodityRowSummaryLabel).join(', ')
