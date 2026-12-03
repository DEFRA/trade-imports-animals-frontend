import { APPROVED, NEW } from '../../../services/transporters/index.js'
import { addressSummary } from '../../consignment-addresses/address-summary.js'
import { copyFor } from '../../copy.js'
import { containsTerm } from '../../../../../client/common/helpers/search-fold.js'
import { renderMacro } from '../../render-macro.js'
import { insViewTransporterUrl } from '../../../../common/helpers/ins-address-book-urls.js'
import { copy as sharedEn } from '../../copy.en.js'
import { copy as sharedCy } from '../../copy.cy.js'

const sharedCopy = copyFor({ en: sharedEn, cy: sharedCy })

const STATUS_CLASSES = {
  [APPROVED]: 'govuk-tag--green',
  [NEW]: 'govuk-tag--magenta'
}

const CELLS_TEMPLATE = 'shared/transport-pages/transporters/_cells.njk'

const approvalNumberTextOf = (record) =>
  record.approvalNumber ?? sharedCopy.notApplicable

/**
 * The transporter list's rows, searching and shown-count messages, worded by a
 * set's copy.
 * @param {object} copy - the set's `transporters` copy.
 */
export const transporterListRows = (copy) => {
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

  const matchingTransporters = (records, query = '') =>
    records.filter((record) => containsTerm(searchTextOf(record), query))

  const shownCountMessages = (rowCount) =>
    Array.from({ length: rowCount }, (_, index) => copy.shownCount(index + 1))

  const transporterRows = (records, { selectedId }) =>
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

  const transporterTableRows = (rows, { returnPath }) =>
    rows.map((row) => [
      {
        html: renderMacro(CELLS_TEMPLATE, 'transporterSelectCell', row, copy),
        attributes: { 'data-search-text': row.searchText }
      },
      { text: row.name, attributes: { 'data-search-words': '' } },
      { text: row.addressText, attributes: { 'data-search-words': '' } },
      {
        text: row.approvalNumberText,
        attributes: { 'data-search-words': '' }
      },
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

  return {
    shownCountMessages,
    matchingTransporters,
    transporterRows,
    transporterTableRows
  }
}
