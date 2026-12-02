import { responseStatusFields, journeyEventFields } from './log-fields.js'
import { messageNaming } from './message-naming.js'

export const journeyLogArguments = (
  { journeyId, reason, err, ...details },
  message,
  extraFields = {}
) => [
  {
    ...(err === undefined ? {} : { err, ...responseStatusFields(err.status) }),
    ...journeyEventFields({ journeyId, reason }),
    ...extraFields
  },
  messageNaming(message, details)
]
