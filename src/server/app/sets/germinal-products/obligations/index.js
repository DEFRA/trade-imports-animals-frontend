import {
  collectionDate,
  commodityCode,
  commodityLine,
  donorNameOrId,
  identificationMark,
  numberOfPackages,
  productionDate,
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
  collectionDate,
  commodityCode,
  commodityLine,
  consignee,
  consignor,
  countryOfOrigin,
  countryOfOriginSubdivisionCode,
  destinationCountry,
  donorNameOrId,
  identificationMark,
  importer,
  internalReferenceNumber,
  numberOfPackages,
  placeOfDestination,
  placeOfOrigin,
  poApprovedReferenceNumber,
  portOfExit,
  productionDate,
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
  donorNameOrId,
  collectionDate,
  productionDate,
  identificationMark,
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
