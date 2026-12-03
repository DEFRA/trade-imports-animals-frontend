import * as state from '../../../../../../engine/index.js'
import { storedAndSpeciesErrorsOf } from './view-model/stored-and-species-errors.js'

export const isReviewRefused = async (request, h) => {
  const { journey, answers, storedAnswers, scope, evaluation } =
    await state.get(request, h)
  if (journey.status === state.SUBMITTED) {
    return false
  }
  if (!scope.readyForCheckYourAnswers) {
    return true
  }
  const errors = await storedAndSpeciesErrorsOf(request, {
    answers,
    storedAnswers,
    evaluation
  })
  return Object.keys(errors).length > 0
}
