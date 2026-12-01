import {
  journeyEventFields,
  responseStatusFields,
  uploadFields
} from '../../../../../../../common/helpers/logging/log-fields.js'
import { messageNaming } from '../../../../../../../common/helpers/logging/message-naming.js'

export const uploadLogLine = (
  { journeyId, uploadId, uploadStatus, correlationId, err, ...details },
  message
) => [
  {
    ...(err === undefined ? {} : { err, ...responseStatusFields(err.status) }),
    ...journeyEventFields({ journeyId }),
    ...uploadFields({ uploadId, uploadStatus })
  },
  messageNaming(message, { correlationId, ...details })
]
