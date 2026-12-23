import {
  obligationByName,
  obligationSet
} from '../model/obligations/manifest.js'
import { purgeFulfilments } from './purge.js'

const clearedObligationIds = () =>
  new Set(
    obligationSet().clearedOnCopy.map((name) => obligationByName(name).id)
  )

const withoutClearedAnswers = (fulfilments) => {
  const clearedIds = clearedObligationIds()
  return Object.fromEntries(
    Object.entries(fulfilments).filter(([id]) => !clearedIds.has(id))
  )
}

export const keptFulfilmentsFrom = (fulfilments) =>
  purgeFulfilments(withoutClearedAnswers(fulfilments)).fulfilments
