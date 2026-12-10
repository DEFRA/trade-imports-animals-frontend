import {
  feature,
  grouped
} from '../../../../../../bridge/fulfilment-bindings.js'
import {
  batchNumber,
  birdBreed,
  commodityCode,
  commodityLine,
  collectionDate,
  description,
  eggMark,
  speciesCommonName,
  classification,
  earTag,
  flockId,
  hatchingDate,
  horseName,
  identificationDetails,
  identificationMark,
  identificationNumber,
  legRing,
  markClip,
  microchip,
  productionDate,
  uniqueCode,
  numberOfAnimals,
  numberOfPackages,
  passport,
  permanentAddress,
  permanentAddressOrigin,
  speciesLatinName,
  tattoo,
  unitRecord
} from '../../../../obligations/index.js'

const line = {
  field: 'commodityLines',
  token: 'line',
  obligation: commodityLine
}

const unit = {
  field: 'animalIdentifiers',
  token: 'unit',
  obligation: unitRecord
}

const lineLeaf = (field, obligation) =>
  grouped({ field, obligation, groups: [line] })

const unitLeaf = (field, obligation) =>
  grouped({ field, obligation, groups: [line, unit] })

export const evaluationBindings = feature('commodities', [
  lineLeaf('commodityCode', commodityCode),
  lineLeaf('speciesLatinName', speciesLatinName),
  lineLeaf('speciesCommonName', speciesCommonName),
  lineLeaf('numberOfAnimalsQuantity', numberOfAnimals),
  lineLeaf('numberOfPackages', numberOfPackages),
  unitLeaf('animalIdentifierPassport', passport),
  unitLeaf('animalIdentifierMicrochip', microchip),
  unitLeaf('horseName', horseName),
  unitLeaf('animalIdentifierEarTag', earTag),
  unitLeaf('animalIdentifierIdentificationNumber', identificationNumber),
  unitLeaf('animalIdentifierFlockId', flockId),
  unitLeaf('animalIdentifierTattoo', tattoo),
  unitLeaf('animalIdentifierLegRing', legRing),
  unitLeaf('animalIdentifierMarkClip', markClip),
  unitLeaf('animalIdentifierUniqueCode', uniqueCode),
  unitLeaf('animalIdentifierClassification', classification),
  unitLeaf('animalIdentifierHatchingDate', hatchingDate),
  unitLeaf('animalIdentifierCollectionDate', collectionDate),
  unitLeaf('animalIdentifierProductionDate', productionDate),
  unitLeaf('birdBreed', birdBreed),
  unitLeaf('eggMark', eggMark),
  unitLeaf('identificationMark', identificationMark),
  unitLeaf('batchNumber', batchNumber),
  unitLeaf('description', description),
  unitLeaf('identificationDetails', identificationDetails),
  unitLeaf('permanentAddress', permanentAddress),
  unitLeaf('permanentAddressOrigin', permanentAddressOrigin)
])
