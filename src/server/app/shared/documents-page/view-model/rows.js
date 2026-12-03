import { BREAK_ANYWHERE_CELL } from '../../../../common/constants/table-cells.js'
import { pagePath } from '../../paths.js'
import { removeButton } from '../contracts/remove-action.js'
import { SCAN_STATUS } from '../scan-poll.js'
import { scanStatusFragments, tagKeyFor } from './fragments/status.js'
import { cellText, dateText } from './fragments/text.js'

export const isViewable = (entry, scanStatus) =>
  Boolean(entry.uploadId) && scanStatus === SCAN_STATUS.COMPLETE

/**
 * The documents table's rows, worded by a set's copy and linked to its page.
 *
 * @param {object} binding
 * @param {object} binding.copy - the set's documents copy.
 * @param {object} binding.page - the set's documents page.
 */
export const documentRowsOf = ({ copy, page }) => {
  const { statusTagHtml } = scanStatusFragments(copy)

  const filePath = (journeyId, uploadId) =>
    pagePath(journeyId, `${page.slug}/${uploadId}/file`)

  const viewFileLink = (entry, index, journeyId) =>
    `<a class="govuk-link" href="${filePath(journeyId, entry.uploadId)}">` +
    `${copy.viewFile}<span class="govuk-visually-hidden"> ${copy.viewFileHidden(index + 1)}</span></a>`

  const actionsCell = ({ entry, index, scanStatus, journeyId }) => ({
    html: isViewable(entry, scanStatus)
      ? `${viewFileLink(entry, index, journeyId)}${removeButton(copy, index)}`
      : removeButton(copy, index),
    classes: 'govuk-!-text-align-right',
    attributes: {
      'data-view-file-text': copy.viewFile,
      'data-view-file-hidden': copy.viewFileHidden(index + 1)
    }
  })

  const statusCell = (entry, scanStatus, tagKey) => ({
    html: statusTagHtml(
      tagKey,
      cellText(copy, entry.accompanyingDocumentReference)
    ),
    attributes: entry.uploadId
      ? {
          'data-upload-id': entry.uploadId,
          'data-scan-status': scanStatus,
          'data-tag-key': tagKey
        }
      : undefined
  })

  const documentRows = (documents, journeyId) =>
    documents.map((item) => {
      const { index, entry, scanStatus } = item
      return [
        {
          text: cellText(copy, entry.accompanyingDocumentReference),
          classes: BREAK_ANYWHERE_CELL
        },
        { text: cellText(copy, copy.types[entry.accompanyingDocumentType]) },
        { text: dateText(copy, entry.accompanyingDocumentDateOfIssue) },
        statusCell(entry, scanStatus, tagKeyFor(item)),
        actionsCell({ entry, index, scanStatus, journeyId })
      ]
    })

  return {
    filePath,
    viewFileLink,
    actionsCell,
    statusCell,
    documentRows
  }
}
