import {
  addedTransporters,
  nameKey,
  parties
} from '../../../../../../../services/transporters/index.js'

export const listedTransporters = async (organisationId) => {
  const added = await addedTransporters(organisationId)
  const addedNames = new Set(added.map((record) => nameKey(record.name)))
  return [
    ...added,
    ...parties().filter((record) => !addedNames.has(nameKey(record.name)))
  ]
}
