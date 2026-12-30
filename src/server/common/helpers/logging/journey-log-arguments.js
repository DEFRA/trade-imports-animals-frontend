import {
  eventFields,
  responseStatusFields,
  tenantFields
} from './log-fields.js'
import { errFieldUnlessLogged } from './logged-error.js'

const errorFieldsOf = (err) => {
  const errField = errFieldUnlessLogged(err)
  return { ...errField, ...responseStatusFields(errField.err?.status) }
}

/**
 * The arguments for one journey log line: the journey id and reason as the
 * event, the organisation as `tenant.id`, the error unless it was already
 * logged where it was raised, and the other values named in `tenant.message`.
 *
 * @param {object} values - `journeyId`, `reason`, `organisationId` and `err`; every other key is named in `tenant.message`
 * @param {string} message - the fixed message, written unchanged
 * @returns {[object, string]} the fields and the message, to spread into a logger call
 */
export const journeyLogArguments = (
  { journeyId, reason, err, ...tenantValues },
  message
) => [
  {
    ...errorFieldsOf(err),
    ...eventFields({ journeyId, reason }),
    ...tenantFields(tenantValues)
  },
  message
]
