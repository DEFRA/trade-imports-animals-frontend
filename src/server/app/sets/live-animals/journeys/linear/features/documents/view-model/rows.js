import { BREAK_ANYWHERE_CELL } from '../../../../../../../../common/constants/table-cells.js'
import { pagePath } from '../../../../../../../shared/paths.js'
import { copyFor } from '../../../../../../../shared/copy.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'
import { escapeHtml } from '../../../../../../../../../shared/escape-html.js'
import { visuallyHiddenText } from '../../../../../../../../common/visually-hidden-text.js'
import { deleteDocumentHref } from '../contracts/delete-document-path.js'
import { REMOVE_LINK_ATTRIBUTE } from '../contracts/remove-link-attribute.js'
import { documentsPage as page } from '../page.js'
import { SCAN_STATUS } from '../scan/scan-poll.js'
import { statusTagHtml, tagKeyFor } from './fragments/status.js'
import { cellText, dateText } from './fragments/text.js'

const copy = copyFor({ en, cy })

export const filePath = (journeyId, uploadId) =>
  pagePath(journeyId, `${page.slug}/${uploadId}/file`)

export const viewFileLink = (entry, index, journeyId) =>
  `<a class="govuk-link" href="${filePath(journeyId, entry.uploadId)}">` +
  `${copy.viewFile}<span class="govuk-visually-hidden"> ${copy.viewFileHidden(index + 1)}</span></a>`

const removeLink = ({ request, journeyId, uploadId, reference }) => {
  const href = escapeHtml(deleteDocumentHref(request, journeyId, uploadId))
  const hiddenReference = visuallyHiddenText(` ${reference}`)
  const classes =
    'govuk-link govuk-!-display-inline-block govuk-!-padding-top-1 govuk-!-padding-bottom-1 govuk-!-margin-left-3'
  return `<a class="${classes}" ${REMOVE_LINK_ATTRIBUTE} href="${href}">${escapeHtml(copy.remove)}${hiddenReference}</a>`
}

const isViewable = (scanStatus) => scanStatus === SCAN_STATUS.COMPLETE

export const actionsCell = ({
  request,
  entry,
  index,
  scanStatus,
  journeyId
}) => {
  const remove = removeLink({
    request,
    journeyId,
    uploadId: entry.uploadId,
    reference: cellText(entry.accompanyingDocumentReference)
  })
  return {
    html: isViewable(scanStatus)
      ? `${viewFileLink(entry, index, journeyId)}${remove}`
      : remove,
    classes: 'govuk-!-text-align-right',
    attributes: {
      'data-view-file-text': copy.viewFile,
      'data-view-file-hidden': copy.viewFileHidden(index + 1)
    }
  }
}

export const statusCell = (entry, scanStatus, tagKey) => ({
  html: statusTagHtml(tagKey, cellText(entry.accompanyingDocumentReference)),
  attributes: {
    'data-upload-id': entry.uploadId,
    'data-scan-status': scanStatus,
    'data-tag-key': tagKey
  }
})

export const documentRows = (request, documents, journeyId) =>
  documents.map((item) => {
    const { index, entry, scanStatus } = item
    return [
      {
        text: cellText(entry.accompanyingDocumentReference),
        classes: BREAK_ANYWHERE_CELL
      },
      { text: cellText(copy.types[entry.accompanyingDocumentType]) },
      { text: dateText(entry.accompanyingDocumentDateOfIssue) },
      statusCell(entry, scanStatus, tagKeyFor(item)),
      actionsCell({ request, entry, index, scanStatus, journeyId })
    ]
  })
