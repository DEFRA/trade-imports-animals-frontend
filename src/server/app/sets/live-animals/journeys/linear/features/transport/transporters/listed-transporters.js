import {
  addedTransporters,
  nameKey,
  parties
} from '../../../../../../../services/transporters/index.js'

/** The transporters the list offers an organisation: every one it has added,
 * newest first, then each shipped transporter whose name none of them
 * carries. */
export const listedTransporters = async (organisationId) => {
  const added = await addedTransporters(organisationId)
  const addedNames = new Set(added.map((record) => nameKey(record.name)))
  return [
    ...added,
    ...parties().filter((record) => !addedNames.has(nameKey(record.name)))
  ]
}
