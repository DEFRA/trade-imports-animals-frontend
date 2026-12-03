import {
  decimalInRange,
  integerInRange,
  oneOfOrBlank,
  requiredIntegerInRange
} from '../../../../../../lib/validate/index.js'
import { copyFor } from '../../../../../../shared/copy.js'
import { consignmentDetailsPageController } from '../../../../../../shared/consignment-details-page/controller.js'
import { numberOfPackagesQuestion } from '../../../../../../shared/consignment-details-page/questions/number-of-packages.js'
import { listsSpeciesIndividually } from '../../../../services/commodities/index.js'
import {
  commodityQuestionHref,
  commodityQuestionPath
} from './commodity-question-detour.js'
import { consignmentDetailsPage as page } from './page.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

const localisedCopy = copyFor({ en, cy })
const copy = localisedCopy.consignmentDetails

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

const packagesQuestion = numberOfPackagesQuestion({
  label: copy.packages.label,
  messages: {
    invalid: copy.errors.packagesWholeNumber,
    max: copy.errors.packagesAboveMax
  }
})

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

const temperatureOptions = [
  { value: 'ambient', text: copy.temperature.options.ambient },
  { value: 'chilled', text: copy.temperature.options.chilled },
  { value: 'frozen', text: copy.temperature.options.frozen }
]

const temperatureQuestion = {
  name: 'temperature',
  check: (field) =>
    oneOfOrBlank(
      field,
      temperatureOptions.map(({ value }) => value)
    ),
  view: {
    legend: copy.temperature.legend,
    hint: copy.temperature.hint,
    options: temperatureOptions
  }
}

export const { meta, routes } = consignmentDetailsPageController({
  page,
  copy,
  selectedCommoditiesCopy: localisedCopy.selectedCommodities,
  lineQuestions: [quantityQuestion, packagesQuestion, totalGrossWeightQuestion],
  pageQuestions: [temperatureQuestion],
  listsSpeciesIndividually,
  detour: { commodityQuestionHref, commodityQuestionPath }
})
