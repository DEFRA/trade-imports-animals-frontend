import {
  integerInRange,
  requiredIntegerInRange
} from '../../../../../../../lib/validate/index.js'
import { copyFor } from '../../../../../../../shared/copy.js'
import { lineFieldOf } from '../../../../../../../shared/consignment-details-page/view-model/values.js'
import {
  BACKEND_QUANTITY_MAX,
  numberOfPackagesQuestion
} from '../../../../../../../shared/consignment-details-page/questions/number-of-packages.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'

const copy = copyFor({ en, cy }).consignmentDetails

const animalsQuestion = {
  name: 'numberOfAnimalsQuantity',
  appliesTo: () => true,
  check: (field, { stored }) => {
    const maxNumberOfAnimals = 9223372036854775807n
    return (stored ? integerInRange : requiredIntegerInRange)(field, {
      min: 1,
      max: maxNumberOfAnimals,
      messages: {
        required: copy.errors.animalsRequired,
        invalid: copy.errors.animalsWholeNumber,
        max: copy.errors.animalsAboveMax(maxNumberOfAnimals)
      }
    })
  },
  view: { label: copy.animals.label, inputmode: 'numeric' }
}

const packagesQuestion = numberOfPackagesQuestion({
  label: copy.packages.label,
  hint: copy.packages.hint,
  messages: {
    invalid: copy.errors.packagesWholeNumber,
    max: copy.errors.packagesAboveMax(BACKEND_QUANTITY_MAX)
  }
})

export const lineQuestions = [animalsQuestion, packagesQuestion]

export const animalsField = (index) => lineFieldOf(animalsQuestion, index)
