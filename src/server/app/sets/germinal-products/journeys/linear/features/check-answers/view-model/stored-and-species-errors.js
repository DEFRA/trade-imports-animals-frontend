import { entryStoredErrors } from '../../../../../../../flow/stored-answers.js'
import { REVIEW_CARDS } from './review-cards.js'
import { speciesErrors } from './species-errors.js'

export const storedAndSpeciesErrorsOf = async (
  request,
  { answers, storedAnswers, evaluation }
) => ({
  ...(await entryStoredErrors(REVIEW_CARDS, answers, {
    request,
    storedAnswers
  })),
  ...speciesErrors(answers, evaluation)
})
