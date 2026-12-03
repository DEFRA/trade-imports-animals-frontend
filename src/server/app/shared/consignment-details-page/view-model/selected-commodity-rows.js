import {
  actionsCell,
  hiddenActionsHeading,
  removeActionCell,
  wrappingCell
} from '../../../../common/constants/table-cells.js'
import { visuallyHiddenText } from '../../../../common/visually-hidden-text.js'
import { escapeHtml } from '../../../../../shared/escape-html.js'
import {
  speciesDisplayName,
  speciesLabel
} from '../../commodity-search-page/species-label.js'
import { buildCommodityGroups } from './commodity-groups.js'

const labelOf = ({ entry }) => speciesLabel(entry)

const commodityRow = ({ code, lines }) => ({
  code,
  labels: lines.map(labelOf),
  lines,
  perSpecies: false
})

const speciesRows = ({ code, lines }) =>
  lines.map((line) => ({
    code,
    labels: [labelOf(line)],
    lines: [line],
    perSpecies: true
  }))

export const buildSelectedCommodityRows = (lines, listsSpeciesIndividually) =>
  buildCommodityGroups(lines).flatMap((group) =>
    listsSpeciesIndividually(group.code)
      ? speciesRows(group)
      : [commodityRow(group)]
  )

const latinNamesOf = (lines) =>
  lines.map(({ entry }) => speciesDisplayName(entry)).join(', ')

const commodityRowLabel = (commodities, { code, lines, perSpecies }) =>
  perSpecies
    ? lines[0].entry.speciesCommonName ||
      speciesDisplayName(lines[0].entry) ||
      code
    : (commodities.commodityNameFor(code) ?? code)

const commodityRowSummaryLabel = (commodities, row) => {
  const latinNames = latinNamesOf(row.lines)
  const label = commodityRowLabel(commodities, row)
  return latinNames ? `${label} (${latinNames})` : label
}

/**
 * The commodity line of a notification summary: each commodity named by its
 * name, by its species for a code listed species by species, and by its code
 * when the set holds no name, with the Latin names in brackets.
 *
 * @param {{ commodityNameFor: Function, listsSpeciesIndividually: Function }} commodities -
 * the set's commodity service.
 * @param {Array<object>} lines - the notification's commodity lines.
 * @returns {string} the commodities, comma-separated.
 */
export const commoditySummaryLabelOf = (commodities, lines) =>
  buildSelectedCommodityRows(lines, commodities.listsSpeciesIndividually)
    .map((row) => commodityRowSummaryLabel(commodities, row))
    .join(', ')

const speciesHtml = (labels) => labels.map(escapeHtml).join(',<br>')

const selectedCommodityCells = ({ code, labels }) => [
  wrappingCell({ text: code }),
  wrappingCell({ html: speciesHtml(labels) })
]

export const buildSelectedCommoditiesTable = (rows, headings) => ({
  head: [headings.commodityCode, headings.species].map((text) =>
    wrappingCell({ text })
  ),
  rows: rows.map(selectedCommodityCells)
})

export const rowLabel = ({ code, labels }) => `${code} ${labels.join(', ')}`

export const buildRemovableCommoditiesTable = (rows, headings, copy) => {
  const table = buildSelectedCommoditiesTable(rows, headings)
  return {
    head: [...table.head, hiddenActionsHeading(headings.actionsHidden)],
    rows: table.rows.map((cells, position) => [
      ...cells,
      removeActionCell({
        action: rows[position].removeAction,
        text: copy.remove,
        hiddenText: rowLabel(rows[position])
      })
    ])
  }
}

const changeLink = (row, copy, changeHref) => {
  const hiddenName = visuallyHiddenText(` ${rowLabel(row)}`)
  return `<a class="govuk-link" href="${escapeHtml(changeHref)}">${escapeHtml(copy.change)}${hiddenName}</a>`
}

export const buildChangeableCommoditiesTable = (
  rows,
  headings,
  countHeading,
  copy,
  changeHref
) => {
  const table = buildSelectedCommoditiesTable(rows, headings)
  return {
    head: [
      ...table.head,
      { text: countHeading },
      hiddenActionsHeading(headings.actionsHidden)
    ],
    rows: table.rows.map((cells, position) => [
      ...cells,
      { text: rows[position].count },
      actionsCell(changeLink(rows[position], copy, changeHref))
    ])
  }
}
