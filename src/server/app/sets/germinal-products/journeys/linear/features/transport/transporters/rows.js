import {
  APPROVED,
  NEW
} from '../../../../../../../services/transporters/index.js'
import { addressSummary } from '../../../../../../../shared/address-summary.js'
import { copyFor } from '../../../../../../../shared/copy.js'
import { containsTerm } from '../../../../../../../../../client/common/helpers/search-fold.js'
import { renderMacro } from '../../../../../../../shared/render-macro.js'
import { insViewTransporterUrl } from '../../../../../../../../common/helpers/ins-address-book-urls.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'
import { copy as sharedEn } from '../../../../../../../shared/copy.en.js'
import { copy as sharedCy } from '../../../../../../../shared/copy.cy.js'

const copy = copyFor({ en, cy }).transporters
const sharedCopy = copyFor({ en: sharedEn, cy: sharedCy })

const STATUS_CLASSES = {
  [APPROVED]: 'govuk-tag--green',
  [NEW]: 'govuk-tag--magenta'
}

const approvalNumberTextOf = (record) =>
  record.approvalNumber ?? sharedCopy.notApplicable

const searchTextOf = (record) =>
  [
    record.name,
    addressSummary(record.address),
    approvalNumberTextOf(record),
    copy.types[record.type],
    copy.statuses[record.status]
  ]
    .filter(Boolean)
    .join(' ')

export const shownCountMessages = (rowCount) =>
  Array.from({ length: rowCount }, (_, index) => copy.shownCount(index + 1))

/** The transporters a search term leaves on the list.
 *
 * An empty term leaves the whole list. */
export const matchingTransporters = (records, query = '') =>
  records.filter((record) => containsTerm(searchTextOf(record), query))

/** One table row per transporter, with the radio that picks it. */
export const transporterRows = (records, { selectedId }) =>
  records.map((record, index) => ({
    id: record.id,
    idPrefix: index === 0 ? 'transporter' : `transporter-${index + 1}`,
    name: record.name,
    addressText: addressSummary(record.address),
    approvalNumberText: approvalNumberTextOf(record),
    type: copy.types[record.type],
    status: {
      text: copy.statuses[record.status],
      classes: STATUS_CLASSES[record.status]
    },
    searchText: searchTextOf(record),
    checked: record.id === selectedId
  }))

const CELLS_TEMPLATE =
  'germinal-products/journeys/linear/features/transport/transporters/_cells.njk'

/** One table row of cells per transporter row, searchable by its search text. */
export const transporterTableRows = (rows, { returnPath }) =>
  rows.map((row) => [
    {
      html: renderMacro(CELLS_TEMPLATE, 'transporterSelectCell', row, copy),
      attributes: { 'data-search-text': row.searchText }
    },
    { text: row.name, attributes: { 'data-search-words': '' } },
    { text: row.addressText, attributes: { 'data-search-words': '' } },
    { text: row.approvalNumberText, attributes: { 'data-search-words': '' } },
    { text: row.type, attributes: { 'data-search-words': '' } },
    {
      html: renderMacro(CELLS_TEMPLATE, 'transporterStatusCell', row),
      attributes: { 'data-search-words': '' }
    },
    {
      html: renderMacro(
        CELLS_TEMPLATE,
        'transporterDetailsCell',
        { ...row, detailsHref: insViewTransporterUrl(row.id, returnPath) },
        copy
      )
    }
  ])
