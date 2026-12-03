import { isBlank } from '../../../lib/answered.js'
import { validate } from '../../../lib/validate/index.js'
import {
  FILE_DOWNLOAD_FAILED,
  FILE_EMPTY,
  FILE_INVALID_TYPE,
  FILE_TOO_LARGE,
  FILE_UPLOAD_FAILED,
  FILE_VIRUS
} from '../../../services/cdp-uploader/file-error-codes.js'
import { ADD_DOCUMENT_ANCHOR } from '../contracts/add-document-anchor.js'
import { DOCUMENTS_ADDED_ANCHOR } from '../contracts/documents-added-anchor.js'
import { fileTypeMessage, oversizeMessage } from '../upload-config.js'
import { fields } from './payload.js'

const FIELD_ORDER = [
  'accompanyingDocumentReference',
  'accompanyingDocumentType',
  'accompanyingDocumentDateOfIssue',
  'file'
]

const inFieldOrder = (errors) =>
  Object.fromEntries(
    FIELD_ORDER.filter((field) => errors[field]).map((field) => [
      field,
      errors[field]
    ])
  )

/**
 * The errors the documents page shows for the add-a-document form, worded by a set's copy.
 *
 * @param {object} binding
 * @param {object} binding.copy - the set's documents copy.
 * @param {number} binding.maxDocuments - how many documents the notification may hold.
 */
export const documentFormErrors = ({ copy, maxDocuments }) => {
  const presenceErrors = (entry) => ({
    ...(entry.accompanyingDocumentReference
      ? {}
      : { accompanyingDocumentReference: copy.errors.referenceRequired }),
    ...(isBlank(entry.accompanyingDocumentDateOfIssue)
      ? { accompanyingDocumentDateOfIssue: copy.errors.dateRequired }
      : {})
  })

  const messageByFileErrorCode = {
    [FILE_VIRUS]: copy.errors.fileVirus,
    [FILE_EMPTY]: copy.errors.fileEmpty,
    [FILE_TOO_LARGE]: oversizeMessage(copy),
    [FILE_INVALID_TYPE]: fileTypeMessage(copy),
    [FILE_UPLOAD_FAILED]: copy.errors.uploadFailed,
    [FILE_DOWNLOAD_FAILED]: copy.errors.fileDownloadFailed
  }

  const fileRequiredFieldError = () => ({ file: copy.errors.fileRequired })

  const submittedFileError = (file) => {
    if (!file?.filename) {
      return fileRequiredFieldError()
    }
    if (file.hasError) {
      return {
        file: messageByFileErrorCode[file.errorCode] ?? copy.errors.uploadFailed
      }
    }
    if (file.contentLength === 0) {
      return { file: copy.errors.fileEmpty }
    }
    return {}
  }

  const documentAddErrors = (payload, bare, fileError) => {
    const { errors } = validate(fields(copy), payload)
    return inFieldOrder({ ...errors, ...presenceErrors(bare), ...fileError })
  }

  const capacityExceededError = () => [
    {
      text: copy.errors.maxDocuments(maxDocuments),
      href: DOCUMENTS_ADDED_ANCHOR
    }
  ]

  const fileTypeFieldError = () => ({ file: fileTypeMessage(copy) })

  const uploadUnavailableError = () => [
    { text: copy.errors.uploadUnavailable, href: ADD_DOCUMENT_ANCHOR }
  ]

  return {
    presenceErrors,
    messageByFileErrorCode,
    fileRequiredFieldError,
    submittedFileError,
    documentAddErrors,
    capacityExceededError,
    fileTypeFieldError,
    uploadUnavailableError
  }
}
