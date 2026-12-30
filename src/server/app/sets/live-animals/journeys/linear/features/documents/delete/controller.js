import Joi from 'joi'

import { TEMPLATES } from '../../../config.js'
import * as state from '../../../../../../../engine/index.js'
import * as kit from '../../../../../../../shared/kit.js'
import { copyFor } from '../../../../../../../shared/copy.js'
import { DOCUMENTS_REFUSAL } from '../contracts/documents-refusal.js'
import { deleteDocumentRoutePath } from '../contracts/delete-document-path.js'
import { removeActionFor } from '../contracts/remove-action.js'
import { UPLOAD_ID_PATTERN, heldUpload } from '../contracts/upload-id.js'
import { documentsPageHref } from '../contracts/upload-session.js'
import { journeyLogArguments } from '../../../../../../../../common/helpers/logging/journey-log-arguments.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'
import { deleteDocumentSummaryRows } from './view-model/summary.js'
import { deleteDocumentPage as page } from './page.js'

const view = `${TEMPLATES}/features/documents/delete/template`
const copy = copyFor({ en, cy })

const get = async (request, h) => {
  const { journey, answers, evaluation } = await state.get(request, h)
  const { journeyId, uploadId } = request.params
  const documentsHref = documentsPageHref(request, journeyId)
  const held = heldUpload(answers, evaluation, uploadId)
  if (!held) {
    request.logger.info(
      ...journeyLogArguments(
        { journeyId, uploadId, reason: DOCUMENTS_REFUSAL.uploadNotHeld },
        'Delete document page refused: upload not held by the journey'
      )
    )
    return h.redirect(documentsHref)
  }
  return h.view(view, {
    ...kit.base(copy.title, {
      backLink: documentsHref,
      journey,
      showJourneyStrip: false
    }),
    copy,
    summaryRows: deleteDocumentSummaryRows(held.entry),
    removeAction: removeActionFor(uploadId),
    formAction: documentsHref,
    cancelHref: documentsHref
  })
}

export const routes = [
  {
    method: 'GET',
    path: deleteDocumentRoutePath(),
    options: {
      ...kit.pageRouteOptions(page),
      validate: {
        params: Joi.object({
          journeyId: Joi.string().required(),
          uploadId: Joi.string().pattern(UPLOAD_ID_PATTERN).required()
        })
      }
    },
    handler: get
  }
]
