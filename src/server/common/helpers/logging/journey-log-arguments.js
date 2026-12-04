import { responseStatusFields, journeyEventFields } from './log-fields.js'
import { isErrorLogged } from './logged-error.js'
import { messageNaming } from './message-naming.js'

const errorFieldsOf = (err) =>
  err === undefined || isErrorLogged(err)
    ? {}
    : { err, ...responseStatusFields(err.status) }

/**
 * The arguments for one journey log line: the journey id and reason as the
 * event, the error unless it was already logged where it was raised, and the
 * other values named in the message after `message`.
 *
 * @param {object} values - `journeyId`, `reason` and `err`; every other key is named in the message
 * @param {string} message - the fixed text the message starts with
 * @param {object} [extraFields] - fields written beside the event
 * @returns {[object, string]} the fields and the message, to spread into a logger call
 */
export const journeyLogArguments = (
  { journeyId, reason, err, ...details },
  message,
  extraFields = {}
) => [
  {
    ...errorFieldsOf(err),
    ...journeyEventFields({ journeyId, reason }),
    ...extraFields
  },
  messageNaming(message, details)
]
