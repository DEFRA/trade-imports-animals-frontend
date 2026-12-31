import { obligationSet } from '../../../../../../model/obligations/manifest.js'
import { compact, unlessBlank } from '../compact.js'
import { UNIT_ANSWER_KEYS, UNIT_ANSWERS } from './unit-answers.js'

const animalCountText = (value) =>
  typeof value === 'number' ? String(value) : value

const identifiersFrom = (obligations) =>
  Object.fromEntries(UNIT_ANSWER_KEYS.map((key) => [key, obligations[key]]))

const unitFrom = (valueAt, identifiers, unitIndex) =>
  compact(
    Object.fromEntries(
      UNIT_ANSWERS.map(({ key }) => [
        identifiers[key].name,
        valueAt(identifiers[key], unitIndex)
      ])
    )
  )

const lineFrom = ({
  obligations,
  identifiers,
  valueAt,
  unitIndexes,
  lineIndex
}) =>
  compact({
    commodityCode: valueAt(obligations.commodityCode, lineIndex),
    speciesLatinName: valueAt(obligations.speciesLatinName, lineIndex),
    speciesCommonName: valueAt(obligations.speciesCommonName, lineIndex),
    numberOfAnimalsQuantity: animalCountText(
      valueAt(obligations.numberOfAnimals, lineIndex)
    ),
    numberOfPackages: valueAt(obligations.numberOfPackages, lineIndex),
    quantity: unlessBlank(valueAt(obligations.quantity, lineIndex)),
    totalGrossWeight: unlessBlank(
      valueAt(obligations.totalGrossWeight, lineIndex)
    ),
    donorNameOrId: unlessBlank(valueAt(obligations.donorNameOrId, lineIndex)),
    collectionDate: unlessBlank(valueAt(obligations.collectionDate, lineIndex)),
    productionDate: unlessBlank(valueAt(obligations.productionDate, lineIndex)),
    identificationMark: unlessBlank(
      valueAt(obligations.identificationMark, lineIndex)
    ),
    animalIdentifiers:
      unitIndexes.length > 0
        ? unitIndexes.map((unitIndex) =>
            unitFrom(valueAt, identifiers, unitIndex)
          )
        : undefined
  })

export const commodityLinesFromFulfilment = (reader) => {
  const obligations = obligationSet()
  const identifiers = identifiersFrom(obligations)
  const identifierObligations = Object.values(identifiers)
  const commodityObligations = [
    obligations.commodityCode,
    obligations.speciesLatinName,
    obligations.speciesCommonName,
    obligations.numberOfAnimals,
    obligations.numberOfPackages,
    obligations.quantity,
    obligations.totalGrossWeight,
    obligations.donorNameOrId,
    obligations.collectionDate,
    obligations.productionDate,
    obligations.identificationMark,
    ...identifierObligations
  ]
  const recordsByObligation = new Map(
    commodityObligations.map((obligation) => [
      obligation,
      reader.records(obligation)
    ])
  )
  const valueAt = (obligation, fulfilmentIndex) =>
    recordsByObligation.get(obligation)[fulfilmentIndex]
  return reader
    .groupFulfilmentIndexes(obligations.commodityLine, commodityObligations)
    .map((lineIndex) =>
      lineFrom({
        obligations,
        identifiers,
        valueAt,
        unitIndexes: reader.groupFulfilmentIndexes(
          obligations.unitRecord,
          identifierObligations,
          lineIndex
        ),
        lineIndex
      })
    )
}
