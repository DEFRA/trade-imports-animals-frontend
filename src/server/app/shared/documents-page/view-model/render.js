import * as kit from '../../kit.js'
import { MAX_POLL_ATTEMPTS, SCAN_STATUS } from '../scan-poll.js'
import {
  ACCEPT_ATTRIBUTE,
  MAX_FILE_SIZE_BYTES,
  MAX_FILE_SIZE_LABEL,
  oversizeMessage,
  allowedFileTypesHint
} from '../upload-config.js'
import { atDocumentCapacity } from '../contracts/max-documents.js'
import { documentFormErrors } from '../form/errors.js'
import { rejectedErrors } from '../scan/summary-errors.js'
import { documentTypeItems } from './fragments/document-type.js'
import { scanStatusFragments } from './fragments/status.js'
import { getAttempt, refreshHref } from './refresh.js'
import { documentRowsOf } from './rows.js'

const unsavedDocumentBody = (copy, saveAction, { unchecked }) =>
  unchecked
    ? copy.errors.documentsUnchecked(saveAction)
    : copy.errors.documentNotSaved(saveAction)

const saveButtonsUploadPath = (extra, addFormClosed) =>
  addFormClosed ||
  extra.unsavedDocument?.correlationId ||
  extra.pendingDocumentRemoval
    ? undefined
    : extra.uploadPath

const addFormStateOf = (
  { copy, maxDocuments },
  documents,
  uploadFormUnavailable
) => {
  const atCapacity = atDocumentCapacity(documents, maxDocuments)
  return {
    addFormClosed: uploadFormUnavailable || atCapacity,
    addFormClosedReason: atCapacity
      ? copy.errors.maxDocuments(maxDocuments)
      : copy.errors.uploadUnavailable
  }
}

const errorSummaryOf = (
  { copy, sharedCopy, maxDocuments },
  documents,
  { errors, summaryErrors, uploadFormUnavailable }
) => {
  const { uploadUnavailableError } = documentFormErrors({ copy, maxDocuments })
  const errorList = [
    ...rejectedErrors(copy, documents),
    ...summaryErrors,
    ...(kit.errorSummary(errors)?.errorList ?? []),
    ...(uploadFormUnavailable ? uploadUnavailableError() : [])
  ]
  return errorList.length
    ? { titleText: sharedCopy.errorSummary.title, errorList }
    : null
}

const uploadLimitsOf = ({ copy, maxDocuments }) => ({
  acceptAttribute: ACCEPT_ATTRIBUTE,
  allowedFileTypesHint: allowedFileTypesHint(copy),
  maxFileSizeLabel: MAX_FILE_SIZE_LABEL,
  maxFileSize: MAX_FILE_SIZE_BYTES,
  maxDocuments,
  oversizeFileMessage: oversizeMessage(copy)
})

const renderDocumentsPage = async (
  binding,
  request,
  h,
  { journey, documents },
  values,
  { errors = {}, summaryErrors = [], extra = {} } = {}
) => {
  const { view, page, copy, sharedCopy } = binding
  const { documentRows } = documentRowsOf({ copy, page })
  const { scanCopyJson } = scanStatusFragments(copy)
  const attempt = getAttempt(request)
  const anyPending = documents.some(
    (item) => item.scanStatus === SCAN_STATUS.PENDING
  )
  const uploadFormUnavailable = !extra.uploadPath
  const addForm = addFormStateOf(binding, documents, uploadFormUnavailable)
  return h
    .view(view, {
      ...kit.base(copy.title, {
        backLink: kit.trailBackLink(request),
        journey,
        page,
        surface: 'display'
      }),
      ...extra,
      uploadFormUnavailable,
      recoverableErrorBody:
        extra.unsavedDocument &&
        unsavedDocumentBody(
          copy,
          sharedCopy.saveActions.saveAndContinue,
          extra.unsavedDocument
        ),
      ...addForm,
      saveButtonsUploadPath: saveButtonsUploadPath(
        extra,
        addForm.addFormClosed
      ),
      copy,
      rows: documentRows(documents, journey.journeyId),
      additionalDocumentRows: copy.guidance.additional.rows.map((row) => [
        { text: row.consignment },
        { text: row.documents }
      ]),
      hasDocuments: documents.length > 0,
      values,
      errors,
      errorSummary: errorSummaryOf(binding, documents, {
        errors,
        summaryErrors,
        uploadFormUnavailable
      }),
      anyPending,
      timedOut: anyPending && attempt >= MAX_POLL_ATTEMPTS,
      refreshHref: refreshHref(request, attempt + 1, extra.uploadSession, page),
      ...uploadLimitsOf(binding),
      scanCopyJson,
      documentTypeItems: documentTypeItems(copy),
      dateOfIssue: kit.dateField('accompanyingDocumentDateOfIssue', {
        label: copy.dateOfIssue.label,
        hint: copy.dateOfIssue.hint,
        value: values.accompanyingDocumentDateOfIssue ?? {},
        error: errors.accompanyingDocumentDateOfIssue
      })
    })
    .header('Cache-Control', 'no-store')
}

/**
 * The render step of a set's documents page.
 *
 * @param {object} binding
 * @param {string} binding.view - the template the set renders.
 * @param {object} binding.page - the set's documents page.
 * @param {object} binding.copy - the set's documents copy.
 * @param {object} binding.sharedCopy - the copy every set shares.
 * @param {number} binding.maxDocuments - how many documents the notification may hold.
 * @returns {Function} `(request, h, pageState, values, options) => Promise<object>`, the page's
 *   response.
 */
export const renderOf = (binding) => (request, h, pageState, values, options) =>
  renderDocumentsPage(binding, request, h, pageState, values, options)
