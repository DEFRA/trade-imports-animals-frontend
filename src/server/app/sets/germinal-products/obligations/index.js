import { internalReferenceNumber } from './sections/misc.js'
import {
  countryOfOrigin,
  countryOfOriginSubdivisionCode,
  regionCode,
  regionCodeRequirement
} from './sections/origin.js'
import {
  consignee,
  consignor,
  importer,
  placeOfDestination,
  placeOfOrigin
} from './sections/parties.js'
import { poApprovedReferenceNumber } from './sections/system.js'

export {
  consignee,
  consignor,
  countryOfOrigin,
  countryOfOriginSubdivisionCode,
  importer,
  internalReferenceNumber,
  placeOfDestination,
  placeOfOrigin,
  poApprovedReferenceNumber,
  regionCode,
  regionCodeRequirement
}

export const obligations = [
  poApprovedReferenceNumber,
  countryOfOrigin,
  countryOfOriginSubdivisionCode,
  regionCodeRequirement,
  regionCode,
  internalReferenceNumber,
  placeOfOrigin,
  consignor,
  consignee,
  importer,
  placeOfDestination
]

export const groups = obligations.filter((obligation) =>
  obligations.some((other) => other.within === obligation)
)

export const carriedOnCopy = obligations.map((obligation) => obligation.name)

export const givenAgainOnCopy = []
