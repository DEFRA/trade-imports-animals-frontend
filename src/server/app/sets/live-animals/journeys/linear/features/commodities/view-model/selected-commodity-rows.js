import * as commodities from '../../../../../services/commodities/index.js'
import {
  actionsCell,
  hiddenActionsHeading,
  removeActionCell,
  wrappingCell
} from '../../../../../../../../common/constants/table-cells.js'
import { visuallyHiddenText } from '../../../../../../../../common/visually-hidden-text.js'
import { escapeHtml } from '../../../../../../../../../shared/escape-html.js'
import { speciesDisplayName, speciesLabel } from '../species-label.js'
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

export const buildSelectedCommodityRows = (lines) =>
  buildCommodityGroups(lines).flatMap((group) =>
    commodities.listsSpeciesIndividually(group.code)
      ? speciesRows(group)
      : [commodityRow(group)]
  )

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

const rowLabel = ({ code, labels }) => `${code} ${labels.join(', ')}`

const changeLink = (row, copy, changeHref) => {
  const hiddenName = visuallyHiddenText(` ${rowLabel(row)}`)
  return `<a class="govuk-link" href="${escapeHtml(changeHref)}">${escapeHtml(copy.change)}${hiddenName}</a>`
}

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

/**
 * The delete confirmation page's Commodity row: every selected commodity
 * labelled by {@link commodityRowLabel}, each with its lines' Latin names in
 * brackets, comma-separated, joined into one comma-separated string.
 *
 * @param {object[]} lines - the notification's commodity lines.
 * @returns {string} the Commodity row's text.
 */
export const commoditySummaryLabel = (lines) =>
  buildSelectedCommodityRows(lines)
    .map((row) => `${commodityRowLabel(row)} (${latinNamesOf(row.lines)})`)
    .join(', ')
