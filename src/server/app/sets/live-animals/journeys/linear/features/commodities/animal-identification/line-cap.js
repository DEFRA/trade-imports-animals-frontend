import * as state from '../../../../../../../engine/index.js'
import { valueAt } from '../../../../../../../lib/path.js'
import { identifiedOncePerSpeciesCommodityCodes } from '../../../../../services/commodities/index.js'

export const isIdentifiedOncePerSpecies = (commodityCode) =>
  identifiedOncePerSpeciesCommodityCodes().includes(commodityCode)

export const declaredAnimalCountOf = (answers, lineIndex) =>
  state.collectionCapAt(answers, [
    'commodityLines',
    lineIndex,
    'animalIdentifiers'
  ])

export const capAllowsEntry = (cap) => cap !== null && cap > 0

export const identifierCapOf = (answers, lineIndex) => {
  const declaredCount = declaredAnimalCountOf(answers, lineIndex)
  const commodityCode = valueAt(answers, [
    'commodityLines',
    lineIndex,
    'commodityCode'
  ])
  return capAllowsEntry(declaredCount) &&
    isIdentifiedOncePerSpecies(commodityCode)
    ? 1
    : declaredCount
}

export const acceptsOneRecord = (cap) => cap === 1

export const isAtCap = (cap, recordCount) => cap !== null && recordCount >= cap
