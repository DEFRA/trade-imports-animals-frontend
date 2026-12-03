import * as state from '../../../engine/index.js'
import {
  HTTP_STATUS_BAD_REQUEST,
  HTTP_STATUS_INTERNAL_SERVER_ERROR
} from '../../../lib/http-status.js'
import * as kit from '../../kit.js'
import { documentUploads } from '../../../services/document-uploads/index.js'
import { EMPTY_FORM } from '../form/payload.js'
import { loadPage } from './load-page.js'

const documentAt = (answers, evaluation, index) =>
  state.collectionView(answers, ['documents'], evaluation)[index]?.entry

const removeUpload = async (request, uploadId) => {
  try {
    await documentUploads.remove(uploadId)
    return true
  } catch (err) {
    request.logger.warn(
      { journeyId: request.params.journeyId, uploadId, err },
      'Document not removed: upload service failed, document kept'
    )
    return false
  }
}

const retryStepsOf = ({ render, addFormSessionFields, backToPage }) => {
  const renderRemovalLeftToRetry = async (
    request,
    h,
    pageState,
    pendingDocumentRemoval
  ) =>
    (
      await render(request, h, pageState, EMPTY_FORM, {
        extra: {
          recoverableError: true,
          pendingDocumentRemoval,
          ...(await addFormSessionFields(request, pageState.journey.journeyId))
        }
      })
    ).code(HTTP_STATUS_INTERNAL_SERVER_ERROR)

  const retryProjectionSave = async (
    request,
    h,
    pageState,
    pendingDocumentRemoval
  ) => {
    const { failure } = await kit.recoverableSave(
      request,
      async () => {
        await state.commit(request, h, {
          documents: pageState.answers.documents ?? []
        })
      },
      () =>
        renderRemovalLeftToRetry(request, h, pageState, pendingDocumentRemoval),
      { action: 'save-document-removal', ...pendingDocumentRemoval }
    )
    if (failure) {
      return failure
    }
    return backToPage(request, h)
  }

  return { renderRemovalLeftToRetry, retryProjectionSave }
}

/**
 * The remove step of a set's documents page.
 *
 * @param {object} steps
 * @param {Function} steps.render - renders the page.
 * @param {Function} steps.addFormSessionFields - opens the add form's upload session.
 * @param {Function} steps.backToPage - redirects to the documents page.
 * @returns {Function} `(request, h, index, { retryUploadId }) => Promise<object>`: removes the
 *   document at the index, or retries the removal left unsaved for the given upload.
 */
export const removeDocumentOf = ({
  render,
  addFormSessionFields,
  backToPage
}) => {
  const { renderRemovalLeftToRetry, retryProjectionSave } = retryStepsOf({
    render,
    addFormSessionFields,
    backToPage
  })

  const postRemove = async (
    request,
    h,
    index,
    { retryUploadId = null } = {}
  ) => {
    const pageState = await loadPage(request, h)
    const retryIndex = retryUploadId
      ? pageState.documents.findIndex(
          ({ entry: document }) => document.uploadId === retryUploadId
        )
      : index
    if (retryUploadId && retryIndex === -1) {
      request.logger.info(
        {
          journeyId: request.params.journeyId,
          index,
          uploadId: retryUploadId
        },
        'Document already removed: saving the notification without it'
      )
      return retryProjectionSave(request, h, pageState, {
        index,
        uploadId: retryUploadId
      })
    }

    const entry = documentAt(
      pageState.answers,
      pageState.evaluation,
      retryIndex
    )
    if (!entry) {
      request.logger.info(
        { journeyId: request.params.journeyId, index },
        'Document removal refused: no document at the index'
      )
      return h.response().code(HTTP_STATUS_BAD_REQUEST)
    }

    if (entry.uploadId && !retryUploadId) {
      const removed = await removeUpload(request, entry.uploadId)
      if (!removed) {
        return backToPage(request, h)
      }
    }
    const pendingDocumentRemoval = { index, uploadId: entry.uploadId }
    const { failure } = await kit.recoverableSave(
      request,
      async () => {
        await state.removeEntry(request, h, 'documents', retryIndex)
      },
      () =>
        renderRemovalLeftToRetry(request, h, pageState, pendingDocumentRemoval),
      { action: 'remove-document', ...pendingDocumentRemoval }
    )
    if (failure) {
      return failure
    }

    return backToPage(request, h)
  }

  return postRemove
}
