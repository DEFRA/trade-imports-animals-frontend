import { internalReferenceNumber } from './sections/misc.js'
import {
  countryOfOrigin,
  countryOfOriginSubdivisionCode,
  regionCode,
  regionCodeRequirement
} from './sections/origin.js'
import { poApprovedReferenceNumber } from './sections/system.js'

export {
  countryOfOrigin,
  countryOfOriginSubdivisionCode,
  internalReferenceNumber,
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
  internalReferenceNumber
]

export const groups = obligations.filter((obligation) =>
  obligations.some((other) => other.within === obligation)
)

export const carriedOnCopy = [
  poApprovedReferenceNumber,
  countryOfOrigin,
  countryOfOriginSubdivisionCode,
  regionCodeRequirement,
  regionCode,
  internalReferenceNumber
].map((obligation) => obligation.name)

export const givenAgainOnCopy = []
