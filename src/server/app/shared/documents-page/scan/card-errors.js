import { toArray } from '../../review-page/rows/value-text.js'
import { SCAN_STATUS } from '../scan-poll.js'
import { hasRejectedDocuments, withScanStatus } from './status.js'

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
 * The card errors for the uploaded documents' scans, worded by a set's copy.
 *
 * @param {object} documentsCopy - the set's documents copy.
 * @returns {Function} `(request, answers, { includePending }) => Promise<object>`: the
 * `documents` error for a rejected scan, or for a pending one when `includePending`
 * is true (the default), else none.
 */
export const documentScanCardErrorsOf =
  (documentsCopy) =>
  async (request, answers, { includePending = true } = {}) => {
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
