import * as commodities from '../../../../../services/commodities/index.js'
import {
  actionsCell,
  hiddenActionsHeading
} from '../../../../../../../../common/constants/table-cells.js'
import { visuallyHiddenText } from '../../../../../../../../common/visually-hidden-text.js'
import { escapeHtml } from '../../../../../../../../../shared/escape-html.js'
import { speciesDisplayName } from '../../../../../../../shared/commodity-search-page/species-label.js'
import {
  buildSelectedCommodityRows,
  buildSelectedCommoditiesTable,
  rowLabel
} from '../../../../../../../shared/consignment-details-page/view-model/selected-commodity-rows.js'

export const buildLiveAnimalsCommodityRows = (lines) =>
  buildSelectedCommodityRows(lines, commodities.listsSpeciesIndividually)

const changeLink = (row, copy, changeHref) => {
  const hiddenName = visuallyHiddenText(` ${rowLabel(row)}`)
  return `<a class="govuk-link" href="${escapeHtml(changeHref)}">${escapeHtml(copy.change)}${hiddenName}</a>`
}

export const buildChangeableCommoditiesTable = (
  rows,
  headings,
  copy,
  changeHref
) => {
  const table = buildSelectedCommoditiesTable(rows, headings)
  return {
    head: [
      ...table.head,
      { text: headings.numberOfAnimals },
      hiddenActionsHeading(headings.actionsHidden)
    ],
    rows: table.rows.map((cells, position) => [
      ...cells,
      { text: rows[position].animals },
      actionsCell(changeLink(rows[position], copy, changeHref))
    ])
  }
}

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
