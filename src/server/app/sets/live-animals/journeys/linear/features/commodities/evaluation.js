import {
  feature,
  grouped
} from '../../../../../../bridge/fulfilment-bindings.js'
import {
  commodityCode,
  commodityLine,
  description,
  speciesCommonName,
  earTag,
  horseName,
  identificationDetails,
  microchip,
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
  unitLeaf('animalIdentifierMicrochip', microchip),
  unitLeaf('animalIdentifierPassport', passport),
  unitLeaf('animalIdentifierTattoo', tattoo),
  unitLeaf('animalIdentifierEarTag', earTag),
  unitLeaf('horseName', horseName),
  unitLeaf('identificationDetails', identificationDetails),
  unitLeaf('description', description),
  unitLeaf('permanentAddress', permanentAddress),
  unitLeaf('permanentAddressOrigin', permanentAddressOrigin)
])
