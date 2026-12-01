import { beforeAll, describe, expect, it } from 'vitest'

import { createObligationEvaluator } from '../../../model/obligations/evaluator.js'
import { isBlankValue } from '../../../model/obligations/is-blank-value.js'
import { effectiveStatus } from '../../../model/obligations/state-queries.js'
import {
  destinationCountry,
  obligations,
  portOfExit,
  purposeInInternalMarket,
  reasonForImport
} from './index.js'

let evaluate
beforeAll(() => {
  const evaluator = createObligationEvaluator({ obligations })
  evaluate = (fulfilments) => evaluator.evaluate(fulfilments)
})

const questionsPlayedBy = (reason) => {
  const state = evaluate({ [reasonForImport.id]: reason })
  return obligations
    .filter(({ id }) => state.obligations[id]?.inScope)
    .map(({ name }) => name)
}

describe('germinal import reason obligations', () => {
  it('Should put the purpose in play and no exit date question under Internal market', () => {
    expect(questionsPlayedBy('internalMarket')).toEqual(
      expect.arrayContaining([purposeInInternalMarket.name])
    )
    expect(questionsPlayedBy('internalMarket')).toEqual(
      expect.not.arrayContaining([
        destinationCountry.name,
        portOfExit.name,
        'exitDate'
      ])
    )
  })

  it('Should put the port of exit and destination country in play and no exit date question under Transit', () => {
    expect(questionsPlayedBy('transit')).toEqual(
      expect.arrayContaining([portOfExit.name, destinationCountry.name])
    )
    expect(questionsPlayedBy('transit')).toEqual(
      expect.not.arrayContaining([purposeInInternalMarket.name, 'exitDate'])
    )
  })

  it('Should hold the main import reason mandatory and unmet when none is saved', () => {
    const state = evaluate({})

    expect(effectiveStatus(reasonForImport, '', state)).toBe('mandatory')
    expect(isBlankValue(state.fulfilments?.[reasonForImport.id])).toBe(true)
  })
})
