import { copyFor } from '../../../../../../../../shared/copy.js'
import { isBlank } from '../../../../../../../../lib/answered.js'
import { speciesDisplayName } from '../../../../../../../../shared/commodity-search-page/species-label.js'
import { dateTextOf } from '../../../../../../../../shared/kit.js'
import {
  changeAction,
  editableActions
} from '../../../../../../../../shared/review-page/rows/change-link.js'
import { row } from '../../../../../../../../shared/review-page/rows/summary-row.js'
import { speciesBlockAnchor } from '../../../../../../../../shared/review-page/card-errors.js'
import {
  consignmentDetailsPage,
  identificationPage
} from '../../../commodities/page.js'
import { IDENTIFIER_FIELDS } from '../../../commodities/identified-species.js'
import { copy as commoditiesEn } from '../../../commodities/copy/copy.en.js'
import { copy as commoditiesCy } from '../../../commodities/copy/copy.cy.js'
import { copy as en } from '../../copy/copy.en.js'
import { copy as cy } from '../../copy/copy.cy.js'

const copy = copyFor({ en, cy })
const commoditiesCopy = copyFor({ en: commoditiesEn, cy: commoditiesCy })
const { quantity, packages, totalGrossWeight } =
  commoditiesCopy.consignmentDetails
const { identification } = commoditiesCopy

const weightText = (weight) =>
  isBlank(weight)
    ? weight
    : copy.weightInKilograms(weight, totalGrossWeight.suffix)

const changeCountAction = (changeContext, hiddenText) =>
  changeAction(changeContext, consignmentDetailsPage.slug, hiddenText)

const speciesRows = ({ changeContext, readOnly, speciesName, entry }) => [
  {
    ...row(totalGrossWeight.label, weightText(entry.totalGrossWeight)),
    ...editableActions({
      readOnly,
      actions: changeCountAction(
        changeContext,
        copy.hidden.totalGrossWeight(speciesName)
      )
    })
  },
  {
    ...row(quantity.label, entry.quantity),
    ...editableActions({
      readOnly,
      actions: changeCountAction(
        changeContext,
        copy.hidden.quantity(speciesName)
      )
    })
  },
  {
    ...row(packages.label, entry.numberOfPackages),
    ...editableActions({
      readOnly,
      actions: changeCountAction(
        changeContext,
        copy.hidden.numberOfPackages(speciesName)
      )
    })
  }
]

const identifierValue = (value) =>
  typeof value === 'object' ? dateTextOf(value) : value

const identificationDetails = ({
  changeContext,
  readOnly,
  speciesName,
  entry
}) => ({
  ...editableActions({
    readOnly,
    actions: changeAction(
      changeContext,
      identificationPage.slug,
      copy.hidden.identificationDetails(speciesName)
    )
  }),
  rows: IDENTIFIER_FIELDS.map((field) =>
    row(identification[field].label, identifierValue(entry[field]))
  )
})

export const speciesBlock = ({
  journeyId,
  changeLinkTrail,
  readOnly,
  line: { index, entry }
}) => {
  const changeContext = { journeyId, changeLinkTrail }
  const speciesName = speciesDisplayName(entry)
  return {
    anchor: speciesBlockAnchor(index),
    heading: speciesName,
    rows: speciesRows({ changeContext, readOnly, speciesName, entry }),
    identificationDetails: identificationDetails({
      changeContext,
      readOnly,
      speciesName,
      entry
    })
  }
}
