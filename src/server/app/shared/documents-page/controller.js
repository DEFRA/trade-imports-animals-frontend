import Joi from 'joi'

import { pageRoutePath } from '../paths.js'
import * as state from '../../engine/index.js'
import {
  HTTP_STATUS_BAD_REQUEST,
  HTTP_STATUS_INTERNAL_SERVER_ERROR,
  HTTP_STATUS_NOT_FOUND
} from '../../lib/http-status.js'
import * as kit from '../kit.js'
import { pageRouteOptions } from '../kit.js'
import { copyFor } from '../copy.js'
import { copy as sharedEn } from '../copy.en.js'
import { copy as sharedCy } from '../copy.cy.js'
import { documentUploads } from '../../services/document-uploads/index.js'
import { atDocumentCapacity } from './contracts/max-documents.js'
import { isRemoveAction, removeIndexOf } from './contracts/remove-action.js'
import { UPLOAD_ID_PATTERN, ownsUpload } from './contracts/upload-id.js'
import {
  documentsPageHref,
  isCorrelationHandle,
  returnedCorrelationId
} from './contracts/upload-session.js'
import { documentFormErrors } from './form/errors.js'
import {
  EMPTY_FORM,
  documentFromPayload,
  startsADocument
} from './form/payload.js'
import { claimUploadOf } from './handlers/claim-upload.js'
import { claimReturnedUploadOf } from './handlers/claim-returned-upload.js'
import { removeDocumentOf } from './handlers/remove-document.js'
import { loadPage } from './handlers/load-page.js'
import { addFormSession } from './handlers/add-form-session.js'
import { fileResponse } from './handlers/reads/download.js'
import { unsavedClaimedUpload } from './handlers/unsaved-claim.js'
import { documentsValidation } from './validate.js'
import {
  hasRejectedDocuments,
  rejectedScans,
  scanned,
  withScanStatus
} from './scan/status.js'
import { renderOf } from './view-model/render.js'

const sharedCopy = copyFor({ en: sharedEn, cy: sharedCy })

const getStatus = async (request, h) => {
  const { answers, evaluation } = await state.get(request, h)
  const documents = await withScanStatus(
    state.collectionView(answers, ['documents'], evaluation),
    { refresh: true, request }
  )
  return h.response({ documents: scanned(documents) })
}

const getFile = async (request, h) => {
  const { answers, evaluation } = await state.get(request, h)
  const { journeyId, uploadId } = request.params
  if (!ownsUpload(answers, evaluation, uploadId)) {
    request.logger.info(
      { journeyId, uploadId },
      'Document file refused: upload not held by the journey'
    )
    return h.response().code(HTTP_STATUS_NOT_FOUND)
  }
  return fileResponse(h, await documentUploads.streamFile(uploadId))
}

const addFormSessionFieldsOf = (page) => async (request, journeyId) => {
  try {
    return await addFormSession(request, journeyId, page)
  } catch (err) {
    request.logger.error(
      { err, status: err.status, journeyId },
      'Could not open an upload session'
    )
    return {}
  }
}

const renderAfterServiceFailureOf =
  ({ render, addFormSessionFields }) =>
  async (request, h, pageState, values, { unsavedDocument } = {}) =>
    (
      await render(request, h, pageState, values, {
        extra: {
          recoverableError: true,
          unsavedDocument,
          ...(await addFormSessionFields(request, pageState.journey.journeyId))
        }
      })
    ).code(HTTP_STATUS_INTERNAL_SERVER_ERROR)

const leavePageOf = ({
  page,
  copy,
  render,
  addFormSessionFields,
  renderAfterServiceFailure
}) => {
  const continueToNextPage = async (request, h, pageState, saveChoice) =>
    h.redirect(kit.nextTarget(request, page, pageState.scope, { saveChoice }))

  const renderRejectedDocumentRefusal = async (request, h, pageState) => {
    kit.logRefusal(request, {
      fieldErrors: { documents: copy.errors.someRejected },
      reason: 'scan-rejected',
      rejectedScans: rejectedScans(pageState.documents)
    })
    return (
      await render(request, h, pageState, EMPTY_FORM, {
        extra: await addFormSessionFields(request, pageState.journey.journeyId)
      })
    ).code(HTTP_STATUS_BAD_REQUEST)
  }

  return async (request, h, saveChoice) => {
    const pageState = await loadPage(request, h)
    if (saveChoice.hubExit) {
      return continueToNextPage(request, h, pageState, saveChoice)
    }
    if (hasRejectedDocuments(pageState.documents)) {
      return renderRejectedDocumentRefusal(request, h, pageState)
    }
    const unsaved = await unsavedClaimedUpload(request, pageState)
    if (unsaved.uploadId) {
      kit.logRefusal(request, {
        reason: 'document-taken-on-but-not-listed',
        uploadId: unsaved.uploadId,
        correlationId: unsaved.correlationId
      })
    }
    if (unsaved.uploadId || unsaved.unchecked) {
      return renderAfterServiceFailure(request, h, pageState, EMPTY_FORM, {
        unsavedDocument: unsaved
      })
    }
    return continueToNextPage(request, h, pageState, saveChoice)
  }
}

const refuseUnaddedDocumentOf = ({
  copy,
  maxDocuments,
  render,
  addFormSessionFields
}) => {
  const { capacityExceededError, documentAddErrors, fileRequiredFieldError } =
    documentFormErrors({ copy, maxDocuments })

  return async (request, h, payload) => {
    const pageState = await loadPage(request, h)
    const journeyId = pageState.journey.journeyId
    const values = documentFromPayload(payload)
    const addForm = await addFormSessionFields(request, journeyId)
    if (atDocumentCapacity(pageState.documents, maxDocuments)) {
      request.logger.info(
        { journeyId },
        'Continue refused: the notification is at its document capacity'
      )
      return (
        await render(request, h, pageState, values, {
          summaryErrors: capacityExceededError(),
          extra: addForm
        })
      ).code(HTTP_STATUS_BAD_REQUEST)
    }
    const errors = documentAddErrors(
      payload,
      values,
      addForm.uploadPath ? fileRequiredFieldError() : {}
    )
    return (
      await render(request, h, pageState, values, {
        errors,
        extra: addForm
      })
    ).code(HTTP_STATUS_BAD_REQUEST)
  }
}

const routesOf = (page, { get, post }) => [
  {
    method: 'GET',
    path: pageRoutePath(page.slug),
    options: pageRouteOptions(page),
    handler: get
  },
  {
    method: 'POST',
    path: pageRoutePath(page.slug),
    options: pageRouteOptions(page),
    handler: post
  },
  {
    method: 'GET',
    path: pageRoutePath(`${page.slug}/status`),
    options: pageRouteOptions(page),
    handler: getStatus
  },
  {
    method: 'GET',
    path: pageRoutePath(`${page.slug}/{uploadId}/file`),
    options: {
      ...pageRouteOptions(page),
      validate: {
        params: Joi.object({
          journeyId: Joi.string().required(),
          uploadId: Joi.string().pattern(UPLOAD_ID_PATTERN).required()
        })
      }
    },
    handler: getFile
  }
]

const getOf =
  ({ claimReturnedUpload, addFormSessionFields, render }) =>
  async (request, h) => {
    const pageState = await loadPage(request, h)
    const correlationId = returnedCorrelationId(request)
    if (correlationId) {
      return claimReturnedUpload(request, h, pageState, correlationId)
    }
    const addForm = await addFormSessionFields(
      request,
      pageState.journey.journeyId
    )
    return render(request, h, pageState, EMPTY_FORM, { extra: addForm })
  }

const retryTakingOnTheUploadOf =
  (claimReturnedUpload) => async (request, h, correlationId) => {
    const pageState = await loadPage(request, h)
    request.logger.info(
      { journeyId: pageState.journey.journeyId, correlationId },
      'Taking on the returned upload again, to save the document it was taken on for'
    )
    return claimReturnedUpload(request, h, pageState, correlationId)
  }

const postOf = ({
  claimReturnedUpload,
  postRemove,
  refuseUnaddedDocument,
  leavePage
}) => {
  const retryTakingOnTheUpload = retryTakingOnTheUploadOf(claimReturnedUpload)
  return async (request, h) => {
    const payload = request.payload ?? {}
    const action = payload.action ?? ''
    if (isCorrelationHandle(payload.retryAddCorrelationId)) {
      return retryTakingOnTheUpload(request, h, payload.retryAddCorrelationId)
    }
    if (
      payload.retryRemoveUploadId &&
      UPLOAD_ID_PATTERN.test(payload.retryRemoveUploadId)
    ) {
      return postRemove(request, h, Number(payload.retryRemoveIndex), {
        retryUploadId: payload.retryRemoveUploadId
      })
    }
    if (isRemoveAction(action)) {
      return postRemove(request, h, removeIndexOf(action))
    }
    if (startsADocument(payload)) {
      return refuseUnaddedDocument(request, h, payload)
    }
    return leavePage(request, h, kit.requestSaveChoice(request))
  }
}

/**
 * The documents page of a set: the add-a-document form, the list of documents added, their scan
 * status and their files, worded by the set's copy.
 *
 * @param {object} binding
 * @param {object} binding.page - the set's documents page.
 * @param {object} binding.copy - the set's documents copy.
 * @param {number} binding.maxDocuments - how many documents a notification may hold.
 * @returns {{meta: object, routes: object[]}} the page's dispatch meta and its routes.
 */
export const documentsPageController = ({ page, copy, maxDocuments }) => {
  const validation = documentsValidation(copy)
  const meta = { ...page, collects: ['documents'], validation }

  const claimUpload = claimUploadOf({ copy, maxDocuments })

  const render = renderOf({
    view: 'shared/documents-page/template',
    page,
    copy,
    sharedCopy,
    maxDocuments
  })

  const addFormSessionFields = addFormSessionFieldsOf(page)

  const backToPage = (request, h) =>
    h.redirect(documentsPageHref(request, request.params.journeyId, page))

  const renderAfterServiceFailure = renderAfterServiceFailureOf({
    render,
    addFormSessionFields
  })

  const leavePage = leavePageOf({
    page,
    copy,
    render,
    addFormSessionFields,
    renderAfterServiceFailure
  })

  const claimReturnedUpload = claimReturnedUploadOf({
    claimUpload,
    render,
    addFormSessionFields,
    renderAfterServiceFailure,
    backToPage,
    leavePage
  })

  const postRemove = removeDocumentOf({
    render,
    addFormSessionFields,
    backToPage
  })

  const refuseUnaddedDocument = refuseUnaddedDocumentOf({
    copy,
    maxDocuments,
    render,
    addFormSessionFields
  })

  const get = getOf({ claimReturnedUpload, addFormSessionFields, render })

  const post = postOf({
    claimReturnedUpload,
    postRemove,
    refuseUnaddedDocument,
    leavePage
  })

  return { meta, routes: routesOf(page, { get, post }) }
}
