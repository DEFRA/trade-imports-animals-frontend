import { commodityLine } from '../../engine/test-support.js'
import { buildDispatch } from '../../flow/dispatch.js'
import { SET_ID } from './set.js'
import { dispatchPages } from './journeys/linear/features/index.js'
import { animalIdentificationPage } from './journeys/linear/features/commodities/page.js'
import {
  BOS_TAURUS_ROW,
  FELIS_CATUS_ROW,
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

export const earTagRecord = (index) => ({
  animalIdentifierEarTag: `UK${index + 1}`
})

export const fullyIdentifiedCattleRecord = (index) => ({
  ...earTagRecord(index),
  animalIdentifierPassport: `PA${index + 1}`,
  animalIdentifierTattoo: `TA${index + 1}`
})

export const cattleLine = ({ animals, records, recordOf = earTagRecord }) =>
  lineOf(BOS_TAURUS_ROW, {
    numberOfAnimalsQuantity: String(animals),
    animalIdentifiers: Array.from({ length: records }, (_, index) =>
      recordOf(index)
    )
  })

export const seedFromFranceWithCattle = (counts) =>
  withOriginSaved({ commodityLines: [cattleLine(counts)] })

export const seedFromFranceWithOneEarTaggedCattle = () =>
  seedFromFranceWithCattle({ animals: 1, records: 1 })

export const applyStoredIdentifierRule = (message) => {
  buildDispatch(
    SET_ID,
    dispatchPages.map((page) =>
      page.id === animalIdentificationPage.id
        ? {
            ...page,
            validation: {
              onStored: async () => ({
                errors: { animalIdentifierEarTag: message }
              })
            }
          }
        : page
    )
  )
  return () => buildDispatch(SET_ID, dispatchPages)
}
