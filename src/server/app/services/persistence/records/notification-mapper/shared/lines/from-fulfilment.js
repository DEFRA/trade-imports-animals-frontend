import { obligationSet } from '../../../../../../model/obligations/manifest.js'
import { compact } from '../compact.js'

const IDENTIFIER_KEYS = [
  'microchip',
  'passport',
  'tattoo',
  'earTag',
  'identificationNumber',
  'flockId',
  'legRing',
  'markClip',
  'uniqueCode',
  'classification',
  'hatchingDate',
  'collectionDate',
  'productionDate',
  'horseName',
  'birdBreed',
  'eggMark',
  'identificationMark',
  'batchNumber',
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
    animalIdentifierIdentificationNumber: valueAt(
      identifiers.identificationNumber,
      unitIndex
    ),
    animalIdentifierFlockId: valueAt(identifiers.flockId, unitIndex),
    animalIdentifierLegRing: valueAt(identifiers.legRing, unitIndex),
    animalIdentifierMarkClip: valueAt(identifiers.markClip, unitIndex),
    animalIdentifierUniqueCode: valueAt(identifiers.uniqueCode, unitIndex),
    animalIdentifierClassification: valueAt(
      identifiers.classification,
      unitIndex
    ),
    animalIdentifierHatchingDate: valueAt(identifiers.hatchingDate, unitIndex),
    animalIdentifierCollectionDate: valueAt(
      identifiers.collectionDate,
      unitIndex
    ),
    animalIdentifierProductionDate: valueAt(
      identifiers.productionDate,
      unitIndex
    ),
    horseName: valueAt(identifiers.horseName, unitIndex),
    birdBreed: valueAt(identifiers.birdBreed, unitIndex),
    eggMark: valueAt(identifiers.eggMark, unitIndex),
    identificationMark: valueAt(identifiers.identificationMark, unitIndex),
    batchNumber: valueAt(identifiers.batchNumber, unitIndex),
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
