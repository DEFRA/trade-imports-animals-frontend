import { isStubMode } from '../../../common/services/mode.js'
import {
  APPROVED,
  COMMERCIAL,
  NEW,
  PRIVATE,
  TRANSPORTER_OPTIONS
} from './records.js'
import * as client from './client.js'
import * as stub from './stub/index.js'
import { transporterRowOf, wireTransporterOf } from './to-wire-transporter.js'

export { APPROVED, COMMERCIAL, NEW, PRIVATE }
export {
  COMMERCIAL_TRANSPORTER_COUNTRY_CODE,
  COMMERCIAL_TRANSPORTER_COUNTRY_NAME
} from './commercial-country.js'

const transporterStore = () => (isStubMode() ? stub : client)

/** A transporter's name with its case and spacing folded, so the same name
 * typed two ways gives one key. */
export const nameKey = (name) => name.trim().replace(/\s+/gu, ' ').toLowerCase()

/** Every transporter the service ships, commercial and private together. */
export const parties = () => TRANSPORTER_OPTIONS

/** Every transporter this organisation has added for itself in the address
 * book, as list rows, newest first. */
export const addedTransporters = async (orgId) => {
  const wireTransporters = await transporterStore().listTransporters(orgId)
  return Promise.all(wireTransporters.map(transporterRowOf))
}

/** Saves a transporter a journey form collected to the organisation's
 * address book, so the next notification can pick it instead of asking for
 * it again.
 *
 * @param {string} orgId the organisation the signed-in user is acting for
 * @param {object} party the transporter, in the journey's own record shape
 * @param {string} wireType which kind of transporter it is: `WIRE_PRIVATE`
 *   or `WIRE_COMMERCIAL` from `./wire-types.js`
 * @returns {Promise<object>} the created transporter, as the address book
 *   returned it
 */
export const saveTransporter = (orgId, party, wireType) =>
  transporterStore().createTransporter(
    orgId,
    wireTransporterOf(party, wireType)
  )
