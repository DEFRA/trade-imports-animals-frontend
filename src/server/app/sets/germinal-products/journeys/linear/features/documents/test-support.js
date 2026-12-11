import { ecsLine } from '../../../../../../../common/test-helpers/ecs-log-lines.js'
import { randomUUID } from 'node:crypto'
import { expect } from 'vitest'

import { store } from '../../../../../../engine/store.js'
import {
  driveHandler,
  getHandlerEndingWith
} from '../../../../../../engine/test-support.js'
import { documentUploadSessions } from '../../../../../../services/cdp-uploader/index.js'
import { recordSubmittedUpload } from '../../../../../../services/cdp-uploader/stub.js'
import { documentUploads } from '../../../../../../services/document-uploads/index.js'
import * as documents from './controller.js'
import { removeActionFor } from './contracts/remove-action.js'
import { RETURNED_HANDLE_QUERY } from './contracts/upload-session.js'
import { documentsPage as page } from './page.js'
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE_BYTES } from './upload-config.js'
import {
  journeyEventFields,
  responseStatusFields,
  uploadFields
} from '../../../../../../../common/helpers/logging/log-fields.js'
import { messageNaming } from '../../../../../../../common/helpers/logging/message-naming.js'

export const documentsPageHandler = getHandlerEndingWith(documents, page.slug)

export const addDocumentSubmission = (overrides = {}) => ({
  action: 'add',
  accompanyingDocumentReference: 'GBHC1234567890',
  accompanyingDocumentType: 'ITAHC',
  accompanyingDocumentDateOfIssue: '12/12/2025',
  file: {
    filename: 'itahc-certificate.pdf',
    headers: { 'content-type': 'application/pdf' },
    payload: Buffer.from('pdf-bytes')
  },
  ...overrides
})

export const submitUploadForJourney = async ({ journeyId, submission }) => {
  const correlationId = randomUUID()
  const { uploadId } = await documentUploadSessions.open({
    journeyId,
    correlationId,
    maxFileSize: MAX_FILE_SIZE_BYTES,
    mimeTypes: ALLOWED_MIME_TYPES
  })
  await documentUploads.register({ journeyId, uploadId, correlationId })
  if (!recordSubmittedUpload(uploadId, submission)) {
    throw new Error(`No stand-in upload session to record against: ${uploadId}`)
  }
  return { correlationId, uploadId }
}

export const driveReturnFromUpload = async ({
  submission = addDocumentSubmission(),
  query = {},
  ...options
} = {}) => {
  const journey = await store.create()
  const { correlationId, uploadId } = await submitUploadForJourney({
    journeyId: journey.journeyId,
    submission
  })
  const result = await driveHandler(documentsPageHandler, {
    ...options,
    journeyId: journey.journeyId,
    query: { ...query, [RETURNED_HANDLE_QUERY]: correlationId }
  })
  return { ...result, uploadId }
}

export const loggedErrorOf = (err) => ({
  type: err.name,
  message: err.message,
  stack_trace: expect.any(String),
  ...(err.code === undefined ? {} : { code: err.code })
})

const escapeRegExp = (text) =>
  text.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)

export const ANY_CORRELATION_ID = Symbol('any correlation id')

export const messageForAnyCorrelationId = (message, details = {}) => {
  const named = escapeRegExp(
    messageNaming(message, { correlationId: ANY_CORRELATION_ID, ...details })
  )
  const anyId = named.replace(
    escapeRegExp(String(ANY_CORRELATION_ID)),
    String.raw`\S+`
  )
  return expect.stringMatching(new RegExp(`^${anyId}$`))
}

export const documentsLineFields = ({
  level,
  message,
  journeyId,
  reason,
  uploadId,
  uploadStatus,
  err,
  status,
  correlationId,
  ...details
}) => ({
  level,
  message:
    correlationId === ANY_CORRELATION_ID
      ? messageForAnyCorrelationId(message, details)
      : messageNaming(message, { correlationId, ...details }),
  fields: {
    ...(err === undefined ? {} : { error: loggedErrorOf(err) }),
    ...responseStatusFields(status),
    ...journeyEventFields({ journeyId, reason }),
    ...uploadFields({ uploadId, uploadStatus })
  }
})

export const documentsLine = (upload) => ecsLine(documentsLineFields(upload))

export const storedDocument = (overrides = {}) => ({
  uploadId: randomUUID(),
  accompanyingDocumentType: 'VETERINARY_HEALTH_CERTIFICATE',
  accompanyingDocumentAttachmentType: 'PDF',
  accompanyingDocumentReference: 'GBHC1234567890',
  accompanyingDocumentDateOfIssue: { day: '12', month: '12', year: '2025' },
  ...overrides
})

export const removeDocumentPayload = (uploadId) => ({
  action: removeActionFor(uploadId)
})
