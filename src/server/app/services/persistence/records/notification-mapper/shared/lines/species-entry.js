import { compact } from '../compact.js'
import { isoDateFromDateParts } from '../../../../../../lib/validate/index.js'
import { toWireAddress } from '../../../../../address-book/to-wire-address.js'

const partyFromPermanentAddress = (permanentAddress) =>
  permanentAddress &&
  compact({
    name: permanentAddress.name,
    phone: permanentAddress.phone,
    email: permanentAddress.email,
    address: toWireAddress(permanentAddress.address)
  })

const animalIdentifierFrom = (unit) =>
  compact({
    microchip: unit.animalIdentifierMicrochip,
    passport: unit.animalIdentifierPassport,
    tattoo: unit.animalIdentifierTattoo,
    earTag: unit.animalIdentifierEarTag,
    identificationNumber: unit.animalIdentifierIdentificationNumber,
    flockId: unit.animalIdentifierFlockId,
    legRing: unit.animalIdentifierLegRing,
    markClip: unit.animalIdentifierMarkClip,
    uniqueCode: unit.animalIdentifierUniqueCode,
    classification: unit.animalIdentifierClassification,
    hatchingDate: isoDateFromDateParts(unit.animalIdentifierHatchingDate),
    collectionDate: isoDateFromDateParts(unit.animalIdentifierCollectionDate),
    productionDate: isoDateFromDateParts(unit.animalIdentifierProductionDate),
    horseName: unit.horseName,
    birdBreed: unit.birdBreed,
    eggMark: unit.eggMark,
    identificationMark: unit.identificationMark,
    batchNumber: unit.batchNumber,
    identificationDetails: unit.identificationDetails,
    description: unit.description,
    permanentAddress: partyFromPermanentAddress(unit.permanentAddress)
  })

const commonNameFrom = (line) => line.speciesCommonName

export const speciesEntryFromLine = (line) => {
  const identifierUnits = line.animalIdentifiers ?? []
  const firstUnit = identifierUnits[0] ?? {}
  const latinName = line.speciesLatinName
  return compact({
    value: latinName,
    text: latinName,
    commonName: commonNameFrom(line),
    noOfAnimals: line.numberOfAnimalsQuantity,
    noOfPackages: line.numberOfPackages,
    earTag: firstUnit.animalIdentifierEarTag,
    passport: firstUnit.animalIdentifierPassport,
    microchip: firstUnit.animalIdentifierMicrochip,
    animalIdentifiers:
      identifierUnits.length > 0
        ? identifierUnits.map(animalIdentifierFrom)
        : undefined
  })
}
