import * as state from '../../../../../../engine/index.js'
import { cardStoredErrors } from '../../../../../../flow/stored-answers.js'
import { REVIEW_CARDS } from './view-model/incomplete-cards.js'
import { invalidPartyErrors } from './view-model/invalid-parties.js'
import { toArray } from '../../../../../../shared/review-page/rows/value-text.js'
import { documentScanCardErrorsOf } from '../../../../../../shared/documents-page/scan/card-errors.js'
import { logRefusal } from '../../../../../../shared/kit.js'
import { copyFor } from '../../../../../../shared/copy.js'
import { copy as en } from '../documents/copy/copy.en.js'
import { copy as cy } from '../documents/copy/copy.cy.js'
import { copy as reviewEn } from './copy/copy.en.js'
import { copy as reviewCy } from './copy/copy.cy.js'
import { linesWithUnlistedSpecies } from '../../../../services/commodities/species-check.js'

const documentsCopy = copyFor({ en, cy })
export const documentScanCardErrors = documentScanCardErrorsOf(documentsCopy)
const reviewCopy = copyFor({ en: reviewEn, cy: reviewCy })

const chosenSpecies = (answers) =>
  toArray(answers.commodityLines)
    .filter((line) => line?.commodityCode && line?.speciesLatinName)
    .map((line) => ({
      code: line.commodityCode,
      latinName: line.speciesLatinName
    }))

const draftUnlistedSpecies = async (journey, answers) => {
  if (journey.status !== state.DRAFT) {
    return []
  }
  return linesWithUnlistedSpecies(chosenSpecies(answers))
}

/**
 * The card errors for species reference data no longer lists under their code.
 *
 * @param {object} journey - the journey being reviewed.
 * @param {object} answers - the journey's answers.
 * @param {object} [options]
 * @param {boolean} [options.refused=false] - whether Continue was refused
 * @returns {Promise<object>} `{ whatAreYouImporting: <message> }` when
 * Continue was refused and the draft holds unlisted species, else `{}`.
 */
export const unlistedSpeciesErrors = async (
  journey,
  answers,
  { refused = false } = {}
) => {
  if (!refused) {
    return {}
  }
  const unlisted = await draftUnlistedSpecies(journey, answers)
  if (unlisted.length === 0) {
    return {}
  }
  const speciesWithCodes = unlisted
    .map(({ code, latinName }) => `${latinName} (${code})`)
    .join(', ')
  return {
    whatAreYouImporting: reviewCopy.errors.species.notListed(speciesWithCodes)
  }
}

export const isReviewRefused = async (request, h) => {
  const { journey, answers, storedAnswers, scope } = await state.get(request, h)
  if (journey.status === state.SUBMITTED) {
    return false
  }
  if (!scope.readyForCheckYourAnswers) {
    return true
  }
  if (Object.keys(await invalidPartyErrors(answers)).length > 0) {
    return true
  }
  const invalidCardErrors = await cardStoredErrors(REVIEW_CARDS, answers, {
    request,
    storedAnswers
  })
  if (Object.keys(invalidCardErrors).length > 0) {
    return true
  }
  if (Object.keys(await documentScanCardErrors(request, answers)).length > 0) {
    return true
  }
  const unlisted = await draftUnlistedSpecies(journey, answers)
  if (unlisted.length === 0) {
    return false
  }
  logRefusal(request, {
    level: 'warn',
    reason: 'unlisted-species',
    unlisted
  })
  return true
}
