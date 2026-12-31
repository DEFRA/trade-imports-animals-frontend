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

const stateUnder = (reason) => evaluate({ [reasonForImport.id]: reason })

const questionsPlayedBy = (reason) => {
  const state = stateUnder(reason)
  return obligations
    .filter(({ id }) => state.obligations[id]?.inScope)
    .map(({ name }) => name)
}

describe('germinal import reason obligations', () => {
  it('Should hold the purpose mandatory and the port of exit and destination country out of scope under Internal market', () => {
    const state = stateUnder('internalMarket')

    expect(effectiveStatus(purposeInInternalMarket, '', state)).toBe(
      'mandatory'
    )
    expect(state.obligations[purposeInInternalMarket.id].inScope).toBe(true)
    expect(state.obligations[portOfExit.id].inScope).toBe(false)
    expect(state.obligations[destinationCountry.id].inScope).toBe(false)
  })

  it('Should hold the port of exit and destination country mandatory and the purpose out of scope under Transit', () => {
    const state = stateUnder('transit')

    expect(effectiveStatus(portOfExit, '', state)).toBe('mandatory')
    expect(effectiveStatus(destinationCountry, '', state)).toBe('mandatory')
    expect(state.obligations[portOfExit.id].inScope).toBe(true)
    expect(state.obligations[destinationCountry.id].inScope).toBe(true)
    expect(state.obligations[purposeInInternalMarket.id].inScope).toBe(false)
  })

  it('Should put no exit date question in play under Internal market or Transit', () => {
    expect(questionsPlayedBy('internalMarket')).not.toContain('exitDate')
    expect(questionsPlayedBy('transit')).not.toContain('exitDate')
  })

  it('Should hold the main import reason mandatory and unmet when none is saved', () => {
    const state = evaluate({})

    expect(effectiveStatus(reasonForImport, '', state)).toBe('mandatory')
    expect(isBlankValue(state.fulfilments?.[reasonForImport.id])).toBe(true)
  })
})
