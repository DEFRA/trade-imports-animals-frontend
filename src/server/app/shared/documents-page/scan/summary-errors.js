import { DOCUMENTS_ADDED_ANCHOR } from '../contracts/documents-added-anchor.js'
import { isRejectedByScan } from './status.js'

export const rejectedErrors = (copy, documents) =>
  documents.filter(isRejectedByScan).map((item) => ({
    text: copy.errors.rejected(
      item.entry.filename ?? copy.errors.fileFallbackName
    ),
    href: DOCUMENTS_ADDED_ANCHOR
  }))
