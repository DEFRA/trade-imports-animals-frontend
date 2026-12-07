import { readFileSync } from 'node:fs'
import {
  BOS_TAURUS_ROW,
  FELIS_CATUS_ROW,
  lineOf
} from './journeys/linear/features/commodities/search/test-support.js'

const happyPathValues = JSON.parse(
  readFileSync(
    new URL('./journeys/linear/flow/fixtures/happy-path.json', import.meta.url)
  )
).values

export const completeNotification = () => structuredClone(happyPathValues)

export const itahcAnswers = () => ({
  documents: [
    {
      accompanyingDocumentType: 'ITAHC',
      accompanyingDocumentAttachmentType: 'PDF',
      accompanyingDocumentReference: 'GBHC1234567890',
      accompanyingDocumentDateOfIssue: { day: '12', month: '12', year: '2025' }
    }
  ]
})

export const commodityLine = ({
  commodityCode = '0102',
  speciesLatinName = 'Bos taurus',
  ...fields
} = {}) => ({ commodityCode, speciesLatinName, ...fields })

export const completeCommodityLine = (overrides = {}) => ({
  ...completeNotification().commodityLines[0],
  ...overrides
})

export const originSaved = { countryOfOrigin: 'FR' }

export const withOriginSaved = (seed) => ({ ...originSaved, ...seed })

export const requiredEarlierAnswers = () =>
  withOriginSaved({ commodityLines: [commodityLine()] })

export const seedFromFranceWithCommodityLineOfAnimals = (count) =>
  withOriginSaved({
    commodityLines: [
      {
        ...FELIS_CATUS_ROW,
        numberOfAnimalsQuantity: String(count),
        numberOfPackages: ''
      }
    ]
  })

export const cattleLine = ({ animals, earTags }) =>
  lineOf(BOS_TAURUS_ROW, {
    numberOfAnimalsQuantity: String(animals),
    animalIdentifiers: Array.from({ length: earTags }, (_, index) => ({
      animalIdentifierEarTag: `UK${index + 1}`
    }))
  })

export const seedFromFranceWithCattle = (counts) =>
  withOriginSaved({ commodityLines: [cattleLine(counts)] })

export const seedFromFranceWithOneEarTaggedCattle = () =>
  seedFromFranceWithCattle({ animals: 1, earTags: 1 })
