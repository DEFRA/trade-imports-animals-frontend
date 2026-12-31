import { appliesForGateValue } from '../../../../../../../bridge/applicability.js'
import {
  integerInRange,
  requiredIntegerInRange
} from '../../../../../../../lib/validate/index.js'
import { copyFor } from '../../../../../../../shared/copy.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'

const copy = copyFor({ en, cy }).consignmentDetails

export const LARGEST_STORED_COUNT = 2147483647

export const lineFieldOf = (question, index) => `${question.name}-${index}`

const animalsQuestion = {
  name: 'numberOfAnimalsQuantity',
  appliesTo: () => true,
  check: (field, { stored }) => {
    return (stored ? integerInRange : requiredIntegerInRange)(field, {
      min: 1,
      max: LARGEST_STORED_COUNT,
      messages: {
        required: copy.errors.animalsRequired,
        invalid: copy.errors.animalsWholeNumber,
        max: copy.errors.animalsAboveMax(LARGEST_STORED_COUNT)
      }
    })
  },
  view: { label: copy.animals.label, inputmode: 'numeric' }
}

const packagesQuestion = {
  name: 'numberOfPackages',
  appliesTo: (entry) =>
    appliesForGateValue('numberOfPackages', entry.commodityCode),
  check: (field) =>
    integerInRange(field, {
      min: 1,
      max: LARGEST_STORED_COUNT,
      messages: {
        invalid: copy.errors.packagesWholeNumber,
        max: copy.errors.packagesAboveMax(LARGEST_STORED_COUNT)
      }
    }),
  view: {
    label: copy.packages.label,
    hint: copy.packages.hint,
    inputmode: 'numeric'
  }
}

export const lineQuestions = [animalsQuestion, packagesQuestion]

export const animalsField = (index) => lineFieldOf(animalsQuestion, index)
