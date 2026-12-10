import {
  addedTransporters,
  nameKey,
  parties
} from '../../../../../../../services/transporters/index.js'

const newestOfEachName = (records) => {
  const seenNames = new Set()
  return records.filter((record) => {
    const key = nameKey(record.name)
    if (seenNames.has(key)) {
      return false
    }
    seenNames.add(key)
    return true
  })
}

/** The transporters the list offers an organisation: the newest one it has
 * added under each name, then each shipped transporter whose name none of
 * them carries. */
export const listedTransporters = async (organisationId) => {
  const added = newestOfEachName(await addedTransporters(organisationId))
  const addedNames = new Set(added.map((record) => nameKey(record.name)))
  return [
    ...added,
    ...parties().filter((record) => !addedNames.has(nameKey(record.name)))
  ]
}
