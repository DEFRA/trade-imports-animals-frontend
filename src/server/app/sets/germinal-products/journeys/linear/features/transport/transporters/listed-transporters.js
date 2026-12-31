import {
  addedTransporters,
  nameKey,
  parties
} from '../../../../../../../services/transporters/index.js'

const newestOfEachName = (newestFirst) =>
  [...Map.groupBy(newestFirst, (record) => nameKey(record.name)).values()].map(
    ([newest]) => newest
  )

export const listedTransporters = async (organisationId) => {
  const added = newestOfEachName(await addedTransporters(organisationId))
  const addedNames = new Set(added.map((record) => nameKey(record.name)))
  return [
    ...added,
    ...parties().filter((record) => !addedNames.has(nameKey(record.name)))
  ]
}
