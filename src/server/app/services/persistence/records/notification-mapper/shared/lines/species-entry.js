import {
  isoDateFromDateParts,
  isRealDate
} from '../../../../../../lib/validate/index.js'
import { compact } from '../compact.js'
import { obligationSet } from '../../../../../../model/obligations/manifest.js'
import { UNIT_ANSWERS, toWireValue } from './unit-answers.js'

const wireValuesOf = (unit, obligations, answers, keyOf) =>
  Object.fromEntries(
    answers.map((answer) => [
      keyOf(obligations[answer.key]),
      toWireValue(answer, unit[obligations[answer.key].name])
    ])
  )

const animalIdentifierFrom = (unit) => {
  const obligations = obligationSet()
  const isCoded = ({ key }) => Boolean(obligations[key].code)
  const coded = compact(
    wireValuesOf(
      unit,
      obligations,
      UNIT_ANSWERS.filter(isCoded),
      ({ code }) => code
    )
  )
  return compact({
    ...wireValuesOf(
      unit,
      obligations,
      UNIT_ANSWERS.filter((answer) => !isCoded(answer)),
      ({ name }) => name
    ),
    answers: Object.keys(coded).length > 0 ? coded : undefined
  })
}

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
