import { appliesForGateValue } from '../../../../../../../bridge/applicability.js'
import {
  decimalInRange,
  integerInRange,
  oneOfOrBlank,
  requiredIntegerInRange
} from '../../../../../../../lib/validate/index.js'
import { copyFor } from '../../../../../../../shared/copy.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'

const copy = copyFor({ en, cy }).consignmentDetails

export const lineFieldOf = (question, index) => `${question.name}-${index}`

const quantityQuestion = {
  name: 'quantity',
  appliesTo: () => true,
  check: (field, { stored }) =>
    (stored ? integerInRange : requiredIntegerInRange)(field, {
      min: 1,
      max: 1000,
      messages: {
        required: copy.errors.quantityRequired,
        invalid: copy.errors.quantityWholeNumber,
        max: copy.errors.quantityAboveMax
      }
    }),
  view: { label: copy.quantity.label, inputmode: 'numeric' }
}

const packagesQuestion = {
  name: 'numberOfPackages',
  appliesTo: (entry) =>
    appliesForGateValue('numberOfPackages', entry.commodityCode),
  check: (field) => {
    const largestNumberOfPackages = 2147483647
    return integerInRange(field, {
      min: 1,
      max: largestNumberOfPackages,
      messages: {
        invalid: copy.errors.packagesWholeNumber,
        max: copy.errors.packagesAboveMax
      }
    })
  },
  view: { label: copy.packages.label, inputmode: 'numeric' }
}

const totalGrossWeightQuestion = {
  name: 'totalGrossWeight',
  appliesTo: () => true,
  check: (field) =>
    decimalInRange(field, {
      max: 1000,
      maxDecimalPlaces: 2,
      messages: {
        invalid: copy.errors.totalGrossWeightInvalid,
        max: copy.errors.totalGrossWeightAboveMax,
        decimalPlaces: copy.errors.totalGrossWeightDecimalPlaces
      }
    }),
  view: {
    label: copy.totalGrossWeight.label,
    suffix: copy.totalGrossWeight.suffix,
    inputmode: 'decimal'
  }
}

export const lineQuestions = [
  quantityQuestion,
  packagesQuestion,
  totalGrossWeightQuestion
]

export const TEMPERATURE_FIELD = 'temperature'

const temperatureOptions = [
  { value: 'ambient', text: copy.temperature.options.ambient },
  { value: 'chilled', text: copy.temperature.options.chilled },
  { value: 'frozen', text: copy.temperature.options.frozen }
]

export const temperatureCheck = () =>
  oneOfOrBlank(
    TEMPERATURE_FIELD,
    temperatureOptions.map(({ value }) => value)
  )

export const temperatureView = (value, error) => ({
  name: TEMPERATURE_FIELD,
  legend: copy.temperature.legend,
  hint: copy.temperature.hint,
  error,
  items: temperatureOptions.map((option) => ({
    ...option,
    checked: option.value === value
  }))
})
