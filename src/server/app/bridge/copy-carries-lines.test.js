import { describe, expect, it } from 'vitest'

import { assembleFulfilments } from './assemble-fulfilments.js'
import { carriedFulfilmentsFrom } from './carried-answers.js'
import { projectAnswers } from './fulfilments/index.js'
import { purgeFulfilments } from './purge.js'
import { createObligationEvaluator } from '../model/obligations/evaluator.js'
import { obligationSet } from '../model/obligations/manifest.js'
import { completeNotification } from '../sets/live-animals/test-support.js'
import { linesOf } from '../sets/live-animals/journeys/linear/features/commodities/lines.js'

const { obligations } = obligationSet()
const evaluator = createObligationEvaluator({ obligations })

const copiedAnswers = () => {
  const source = purgeFulfilments(
    assembleFulfilments(completeNotification())
  ).fulfilments
  const carried = carriedFulfilmentsFrom(source)
  return {
    answers: projectAnswers(carried),
    evaluation: evaluator.evaluate(carried)
  }
}

describe('a copied notification', () => {
  it('Should keep its commodity lines, so the overview still counts them', () => {
    const { answers, evaluation } = copiedAnswers()

    expect(linesOf(answers, evaluation).length).toBeGreaterThan(0)
  })

  it('Should carry no package count on any line, so the overview shows no packages total', () => {
    const { answers, evaluation } = copiedAnswers()

    for (const { entry } of linesOf(answers, evaluation)) {
      expect(entry.numberOfPackages ?? '').toBe('')
    }
  })
})
