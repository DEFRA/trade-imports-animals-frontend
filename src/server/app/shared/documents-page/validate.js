import { compose, pageValidation } from '../../lib/validate/index.js'
import * as documentTypes from '../../services/document-types/index.js'

const isStaleType = (validTypes, doc) =>
  !validTypes.has(doc.accompanyingDocumentType)

const isStaleAttachment = (validAttachments, doc) =>
  !validAttachments.has(doc.accompanyingDocumentAttachmentType)

/**
 * The documents page's validation, worded by a set's copy.
 *
 * @param {object} copy - the set's documents copy.
 */
export const documentsValidation = (copy) => {
  const listErrors = (documents) => {
    const validTypes = new Set(documentTypes.documentTypes())
    const validAttachments = new Set(documentTypes.attachmentTypes())
    const stale = documents.some(
      (doc) =>
        isStaleType(validTypes, doc) || isStaleAttachment(validAttachments, doc)
    )
    return stale ? { documents: copy.errors.someNoLongerValid } : {}
  }

  return pageValidation({
    fields: () => compose(),
    checks: (values, { stored } = {}) =>
      stored ? listErrors(values.documents) : {},
    fromPayload: () => ({ documents: [] }),
    fromAnswers: (answers) => ({
      documents: [answers.documents ?? []].flat()
    })
  })
}
