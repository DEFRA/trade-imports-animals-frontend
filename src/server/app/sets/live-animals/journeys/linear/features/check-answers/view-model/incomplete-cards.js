import { copyFor } from '../../../../../../../shared/copy.js'
import {
  cardAnchorOf,
  decorateWithCardErrors,
  errorAnchorHref,
  unfinishedCardErrors
} from '../../../../../../../shared/review-page/card-errors.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'

const copy = copyFor({ en, cy })

/**
 * The review page's cards in page order, each with the task rows whose answers
 * it shows and the id the error summary links to.
 */
export const REVIEW_CARDS = [
  { id: 'originOfImport', anchor: 'origin-of-import', rows: ['origin'] },
  {
    id: 'whatAreYouImporting',
    anchor: 'what-are-you-importing',
    rows: ['commodities']
  },
  {
    id: 'mainImportReason',
    anchor: 'main-import-reason',
    rows: ['importReason']
  },
  {
    id: 'commodityDetails',
    anchor: 'commodity-details',
    fallbackAnchor: 'description-of-the-goods',
    rows: ['consignmentDetails', 'animalIdentification']
  },
  {
    id: 'additionalDetails',
    anchor: 'additional-details',
    rows: ['additionalDetails']
  },
  {
    id: 'arrivalDetails',
    anchor: 'arrival-details',
    rows: ['arrivalDetails', 'transitCountries']
  },
  {
    id: 'transportDetails',
    anchor: 'transport-details',
    rows: ['transporter']
  },
  { id: 'documents', anchor: 'documents', rows: ['documents'] },
  {
    id: 'consignmentAddresses',
    anchor: 'addresses',
    rows: ['addresses']
  }
]

export const incompleteCardErrors = (answers, scope, evaluation) =>
  unfinishedCardErrors(
    REVIEW_CARDS,
    copy.errors.cards,
    answers,
    scope,
    evaluation
  )

export const reviewCardAnchor = (id) => cardAnchorOf(REVIEW_CARDS, id)

export const reviewErrorAnchorHref = (key, pageAnchors) =>
  errorAnchorHref(REVIEW_CARDS, key, pageAnchors)

export const withCardErrors = (sections, cardErrors) =>
  decorateWithCardErrors(REVIEW_CARDS, sections, cardErrors)
