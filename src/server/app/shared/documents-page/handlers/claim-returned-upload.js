import { HTTP_STATUS_BAD_REQUEST } from '../../../lib/http-status.js'
import * as state from '../../../engine/index.js'
import * as kit from '../../kit.js'
import { EMPTY_FORM } from '../form/payload.js'

const isAlreadySaved = (pageState, uploadId) =>
  pageState.documents.some(
    ({ entry: document }) => document.uploadId === uploadId
  )

const saveClaimedEntryOf =
  ({ renderAfterServiceFailure }) =>
  (request, h, pageState, entry, correlationId) =>
    kit.recoverableSave(
      request,
      async () => {
        await state.appendEntry(request, h, 'documents', entry)
      },
      async (err) => {
        request.logger.error(
          {
            err,
            journeyId: pageState.journey.journeyId,
            uploadId: entry.uploadId,
            correlationId
          },
          'Took on the returned upload but could not save the document'
        )
        return renderAfterServiceFailure(request, h, pageState, EMPTY_FORM, {
          unsavedDocument: { uploadId: entry.uploadId, correlationId }
        })
      },
      {
        action: 'save-document-taken-on',
        uploadId: entry.uploadId,
        correlationId
      }
    )

/**
 * The step that takes on the upload a returning browser brought back.
 *
 * @param {object} steps
 * @param {Function} steps.claimUpload - takes on the returned upload.
 * @param {Function} steps.render - renders the page.
 * @param {Function} steps.addFormSessionFields - opens the add form's upload session.
 * @param {Function} steps.renderAfterServiceFailure - renders the page after a service failed.
 * @param {Function} steps.backToPage - redirects to the documents page.
 * @param {Function} steps.leavePage - leaves the page by the trader's save choice.
 * @returns {Function} `(request, h, pageState, correlationId) => Promise<object>`.
 */
export const claimReturnedUploadOf = ({
  claimUpload,
  render,
  addFormSessionFields,
  renderAfterServiceFailure,
  backToPage,
  leavePage
}) => {
  const renderRefusedClaim = async (request, h, pageState, claimed) =>
    (
      await render(request, h, pageState, claimed.values, {
        errors: claimed.errors ?? {},
        summaryErrors: claimed.summaryErrors ?? [],
        extra: await addFormSessionFields(request, pageState.journey.journeyId)
      })
    ).code(HTTP_STATUS_BAD_REQUEST)

  const saveClaimedEntry = saveClaimedEntryOf({ renderAfterServiceFailure })

  const routeAfterClaim = (request, h, { saveChoice, addsAnother }) =>
    addsAnother ? backToPage(request, h) : leavePage(request, h, saveChoice)

  const claimReturnedUpload = async (request, h, pageState, correlationId) => {
    const claimed = await claimUpload(request, correlationId, pageState)
    if (!claimed) {
      return backToPage(request, h)
    }
    if (claimed.takeOnFailed) {
      return renderAfterServiceFailure(
        request,
        h,
        pageState,
        claimed.values ?? EMPTY_FORM
      )
    }
    if (claimed.errors || claimed.summaryErrors) {
      return renderRefusedClaim(request, h, pageState, claimed)
    }
    if (claimed.entry && !isAlreadySaved(pageState, claimed.entry.uploadId)) {
      const { failure } = await saveClaimedEntry(
        request,
        h,
        pageState,
        claimed.entry,
        correlationId
      )
      if (failure) {
        return failure
      }
    }
    return routeAfterClaim(request, h, claimed)
  }

  return claimReturnedUpload
}
