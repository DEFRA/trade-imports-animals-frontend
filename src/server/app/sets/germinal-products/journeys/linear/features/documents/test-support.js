import {
  ecsError,
  ecsLine
} from '../../../../../../../common/test-helpers/ecs-log-lines.js'
import { randomUUID } from 'node:crypto'
import { expect } from 'vitest'

import { store } from '../../../../../../engine/store.js'
import {
  driveHandler,
  journeyLineLogged,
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
import { namedValuesText } from '../../../../../../../common/helpers/logging/named-values-text.js'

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

const escapeRegExp = (text) =>
  text.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)

export const ANY_VALUE = Symbol('any value')

const isAsymmetricMatcher = (value) =>
  typeof value?.asymmetricMatch === 'function'

const refuseAsymmetricMatchers = (values) => {
  for (const [name, value] of Object.entries(values)) {
    if (isAsymmetricMatcher(value)) {
      throw new TypeError(
        `${name} is an asymmetric matcher: pass ANY_VALUE to match any value`
      )
    }
  }
}

const tenantMessageMatching = (values) => {
  refuseAsymmetricMatchers(values)
  const text = namedValuesText(values)
  if (!text?.includes(String(ANY_VALUE))) {
    return text
  }
  const anyValue = escapeRegExp(String(ANY_VALUE))
  const pattern = escapeRegExp(text).replaceAll(anyValue, String.raw`\S+`)
  return expect.stringMatching(new RegExp(`^${pattern}$`))
}

export const documentsLogged = ({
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
}) => {
  const tenantMessage = tenantMessageMatching({
    uploadId,
    uploadStatus,
    correlationId,
    ...details
  })
  const line = journeyLineLogged({
    level,
    message,
    journeyId,
    reason,
    statusCode: status,
    error: err === undefined ? undefined : ecsError(err)
  })
  return tenantMessage === undefined
    ? line
    : {
        ...line,
        fields: { ...line.fields, tenant: { message: tenantMessage } }
      }
}

export const documentsLine = (upload) => ecsLine(documentsLogged(upload))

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
