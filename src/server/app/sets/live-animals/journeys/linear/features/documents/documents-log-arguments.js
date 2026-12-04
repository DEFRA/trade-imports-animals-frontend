import { uploadFields } from '../../../../../../../common/helpers/logging/log-fields.js'
import { journeyLogArguments } from '../../../../../../../common/helpers/logging/journey-log-arguments.js'

export const documentsLogArguments = (
  { uploadId, uploadStatus, ...journeyValues },
  message
) =>
  journeyLogArguments(
    journeyValues,
    message,
    uploadFields({ uploadId, uploadStatus })
  )
