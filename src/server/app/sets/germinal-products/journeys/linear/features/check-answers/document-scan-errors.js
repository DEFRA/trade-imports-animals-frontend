import { copyFor } from '../../../../../../shared/copy.js'
import { toArray } from '../../../../../../lib/to-array.js'
import { SCAN_STATUS } from '../../../../../../shared/document-upload/scan-poll.js'
import {
  hasRejectedDocuments,
  withScanStatus
} from '../documents/scan/status.js'
import { copy as en } from '../documents/copy/copy.en.js'
import { copy as cy } from '../documents/copy/copy.cy.js'

const documentsCopy = copyFor({ en, cy })

const documentScanStatuses = async (request, answers) => {
  const documents = toArray(answers.documents)
  if (documents.length === 0) {
    return []
  }
  return withScanStatus(
    documents.map((entry) => ({ entry })),
    { refresh: false, request }
  )
}

/**
 * The card errors for the uploaded documents' scans.
 *
 * @param {object} request - the request being answered.
 * @param {object} answers - the journey's answers.
 * @param {object} [options]
 * @param {boolean} [options.includePending=true] - whether a pending scan counts as an error
 * @returns {Promise<object>} the `documents` error for a rejected scan, or for
 * a pending one when `includePending` is true, else none.
 */
export const documentScanCardErrors = async (
  request,
  answers,
  { includePending = true } = {}
) => {
  const withStatus = await documentScanStatuses(request, answers)
  if (hasRejectedDocuments(withStatus)) {
    return { documents: documentsCopy.errors.someRejected }
  }
  if (
    includePending &&
    withStatus.some((doc) => doc.scanStatus === SCAN_STATUS.PENDING)
  ) {
    return { documents: documentsCopy.errors.someStillScanning }
  }
  return {}
}
