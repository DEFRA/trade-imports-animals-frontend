import { obligationSet } from '../../../../../../model/obligations/manifest.js'
import { compact, unlessBlank } from '../compact.js'

const IDENTIFIER_KEYS = [
  'microchip',
  'passport',
  'tattoo',
  'earTag',
  'horseName',
  'identificationDetails',
  'description',
  'permanentAddress'
]

const animalCountText = (value) =>
  typeof value === 'number' ? String(value) : value

const identifiersFrom = (obligations) =>
  Object.fromEntries(IDENTIFIER_KEYS.map((key) => [key, obligations[key]]))

const unitFrom = (valueAt, identifiers, unitIndex) =>
  compact({
    animalIdentifierMicrochip: valueAt(identifiers.microchip, unitIndex),
    animalIdentifierPassport: valueAt(identifiers.passport, unitIndex),
    animalIdentifierTattoo: valueAt(identifiers.tattoo, unitIndex),
    animalIdentifierEarTag: valueAt(identifiers.earTag, unitIndex),
    horseName: valueAt(identifiers.horseName, unitIndex),
    identificationDetails: valueAt(
      identifiers.identificationDetails,
      unitIndex
    ),
    description: valueAt(identifiers.description, unitIndex),
    permanentAddress: valueAt(identifiers.permanentAddress, unitIndex)
  })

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
