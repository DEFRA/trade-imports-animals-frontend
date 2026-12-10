import { compact } from '../compact.js'
import { obligationSet } from '../../../../../../model/obligations/manifest.js'
import { UNIT_ANSWERS, toWireValue } from './unit-answers.js'

const animalIdentifierFrom = (unit) => {
  const obligations = obligationSet()
  return compact(
    Object.fromEntries(
      UNIT_ANSWERS.map((answer) => [
        answer.key,
        toWireValue(answer, unit[obligations[answer.key].name])
      ])
    )
  )
}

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
