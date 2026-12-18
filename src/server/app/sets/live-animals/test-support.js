import { commodityLine } from '../../engine/test-support.js'
import {
  BOS_TAURUS_ROW,
  FELIS_CATUS_ROW,
  GALLUS_GALLUS_ROW,
  lineOf
} from './journeys/linear/features/commodities/search/test-support.js'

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

export const lineWithRecords = (row, { animals, records }) =>
  lineOf(row, {
    numberOfAnimalsQuantity: String(animals),
    animalIdentifiers: records
  })

const numberedRecords = (count, recordNumbered) =>
  Array.from({ length: count }, (_, index) => recordNumbered(index + 1))

export const cattleLine = ({ animals, earTags }) =>
  lineWithRecords(BOS_TAURUS_ROW, {
    animals,
    records: numberedRecords(earTags, (number) => ({
      animalIdentifierEarTag: `UK${number}`
    }))
  })

export const chickenFlockLine = ({ animals, flockIds }) =>
  lineWithRecords(GALLUS_GALLUS_ROW, {
    animals,
    records: numberedRecords(flockIds, (number) => ({
      animalIdentifierFlockId: `FLOCK${number}`
    }))
  })

export const seedFromFranceWithCattle = (counts) =>
  withOriginSaved({ commodityLines: [cattleLine(counts)] })

export const seedFromFranceWithOneEarTaggedCattle = () =>
  seedFromFranceWithCattle({ animals: 1, earTags: 1 })
