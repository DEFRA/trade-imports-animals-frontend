import {
  commodityCode,
  commodityLine,
  numberOfPackages,
  quantity,
  speciesCommonName,
  speciesLatinName,
  temperature,
  totalGrossWeight
} from './sections/commodities.js'
import {
  destinationCountry,
  portOfExit,
  purposeInInternalMarket,
  reasonForImport
} from './sections/import-reason.js'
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
  commodityCode,
  commodityLine,
  consignee,
  consignor,
  countryOfOrigin,
  countryOfOriginSubdivisionCode,
  destinationCountry,
  importer,
  internalReferenceNumber,
  numberOfPackages,
  placeOfDestination,
  placeOfOrigin,
  poApprovedReferenceNumber,
  portOfExit,
  purposeInInternalMarket,
  quantity,
  reasonForImport,
  regionCode,
  regionCodeRequirement,
  speciesCommonName,
  speciesLatinName,
  temperature,
  totalGrossWeight
}

export const obligations = [
  poApprovedReferenceNumber,
  countryOfOrigin,
  countryOfOriginSubdivisionCode,
  regionCodeRequirement,
  regionCode,
  internalReferenceNumber,
  commodityLine,
  commodityCode,
  speciesLatinName,
  speciesCommonName,
  quantity,
  numberOfPackages,
  totalGrossWeight,
  temperature,
  reasonForImport,
  purposeInInternalMarket,
  destinationCountry,
  portOfExit,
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
