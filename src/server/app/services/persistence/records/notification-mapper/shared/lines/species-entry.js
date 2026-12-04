import {
  isoDateFromDateParts,
  isRealDate
} from '../../../../../../lib/validate/index.js'
import { compact } from '../compact.js'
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
    horseName: unit.horseName,
    identificationDetails: unit.identificationDetails,
    description: unit.description,
    permanentAddress: partyFromPermanentAddress(unit.permanentAddress)
  })

const commonNameFrom = (line) => line.speciesCommonName

const dateOnlyFrom = (dateAnswer) => {
  const { day, month, year } = dateAnswer ?? {}
  return isRealDate(Number(year), Number(month), Number(day))
    ? isoDateFromDateParts(dateAnswer)
    : undefined
}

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
    quantity: line.quantity,
    totalGrossWeight: line.totalGrossWeight,
    donorNameOrId: line.donorNameOrId,
    collectionDate: dateOnlyFrom(line.collectionDate),
    productionDate: dateOnlyFrom(line.productionDate),
    identificationMark: line.identificationMark,
    earTag: firstUnit.animalIdentifierEarTag,
    passport: firstUnit.animalIdentifierPassport,
    microchip: firstUnit.animalIdentifierMicrochip,
    animalIdentifiers:
      identifierUnits.length > 0
        ? identifierUnits.map(animalIdentifierFrom)
        : undefined
  })
}
