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
import { arrivalDateAtPort, portOfEntry } from './sections/arrival.js'
import {
  accompanyingDocumentAttachmentType,
  accompanyingDocumentDateOfIssue,
  accompanyingDocumentReference,
  accompanyingDocumentType,
  documentFilename,
  documents,
  documentUploadId
} from './sections/documents.js'
import {
  animalsCertifiedFor,
  internalReferenceNumber
} from './sections/misc.js'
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
import {
  commercialTransporter,
  meansOfTransport,
  privateTransporter,
  transitedCountries,
  transportDocumentReference,
  transportIdentification,
  transporterType
} from './sections/transport.js'

export {
  accompanyingDocumentAttachmentType,
  accompanyingDocumentDateOfIssue,
  accompanyingDocumentReference,
  accompanyingDocumentType,
  animalsCertifiedFor,
  arrivalDateAtPort,
  commercialTransporter,
  documentFilename,
  documents,
  documentUploadId,
  meansOfTransport,
  portOfEntry,
  privateTransporter,
  transitedCountries,
  transportDocumentReference,
  transportIdentification,
  transporterType,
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
  placeOfDestination,
  transporterType,
  commercialTransporter,
  privateTransporter,
  meansOfTransport,
  transportIdentification,
  transportDocumentReference,
  transitedCountries,
  arrivalDateAtPort,
  portOfEntry,
  animalsCertifiedFor,
  documents,
  accompanyingDocumentType,
  accompanyingDocumentAttachmentType,
  accompanyingDocumentReference,
  accompanyingDocumentDateOfIssue,
  documentUploadId,
  documentFilename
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
  internalReferenceNumber,
  commodityLine,
  commodityCode,
  speciesLatinName,
  speciesCommonName,
  temperature,
  reasonForImport,
  purposeInInternalMarket,
  destinationCountry,
  portOfExit,
  animalsCertifiedFor,
  placeOfOrigin,
  consignor,
  consignee,
  importer,
  placeOfDestination
].map((obligation) => obligation.name)

export const givenAgainOnCopy = [
  quantity,
  numberOfPackages,
  totalGrossWeight,
  donorNameOrId,
  collectionDate,
  productionDate,
  identificationMark,
  portOfEntry,
  arrivalDateAtPort,
  meansOfTransport,
  transportIdentification,
  transportDocumentReference,
  transitedCountries,
  transporterType,
  commercialTransporter,
  privateTransporter,
  documents,
  accompanyingDocumentType,
  accompanyingDocumentAttachmentType,
  accompanyingDocumentReference,
  accompanyingDocumentDateOfIssue,
  documentUploadId,
  documentFilename
].map((obligation) => obligation.name)
