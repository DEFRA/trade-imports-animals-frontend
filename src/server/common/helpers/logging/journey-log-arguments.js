import {
  journeyEventFields,
  responseStatusFields,
  tenantFields
} from './log-fields.js'
import { isErrorLogged } from './logged-error.js'

const errorFieldsOf = (err) =>
  err === undefined || isErrorLogged(err)
    ? {}
    : { err, ...responseStatusFields(err.status) }

/**
 * The arguments for one journey log line: the journey id and reason as the
 * event, the organisation as the tenant id, the error unless it was already
 * logged where it was raised, and the other values named in the tenant message.
 *
 * @param {object} values - `journeyId`, `reason`, `organisationId` and `err`; every other key is named in the tenant message
 * @param {string} message - the fixed message, written unchanged
 * @returns {[object, string]} the fields and the message, to spread into a logger call
 */
export const journeyLogArguments = (
  { journeyId, reason, err, ...tenantValues },
  message
) => [
  {
    ...errorFieldsOf(err),
    ...journeyEventFields({ journeyId, reason }),
    ...tenantFields(tenantValues)
  },
  message
]
