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

const lineLeaf = (field, obligation, options = {}) =>
  grouped({ field, obligation, groups: [line], ...options })

const unitLeaf = (field, obligation) =>
  grouped({ field, obligation, groups: [line, unit] })

const toNumberWhenParses = (value) => {
  if (typeof value !== 'string' || value.trim() === '') {
    return value
  }
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : value
}

export const evaluationBindings = feature('commodities', [
  lineLeaf('commodityCode', commodityCode),
  lineLeaf('speciesLatinName', speciesLatinName),
  lineLeaf('speciesCommonName', speciesCommonName),
  lineLeaf('numberOfAnimalsQuantity', numberOfAnimals, {
    convert: toNumberWhenParses
  }),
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
