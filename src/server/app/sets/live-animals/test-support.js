import { readFileSync } from 'node:fs'
import { expect } from 'vitest'

import {
  expectOneLogged,
  journeyLineLogged
} from '../../engine/test-support.js'
import { dashboardPath } from '../../shared/paths.js'
import {
  BOS_TAURUS_ROW,
  FELIS_CATUS_ROW,
  GALLUS_GALLUS_ROW,
  lineOf
} from './journeys/linear/features/commodities/search/test-support.js'
import { SET_ID } from './set.js'

const happyPathValues = JSON.parse(
  readFileSync(
    new URL('./journeys/linear/flow/fixtures/happy-path.json', import.meta.url)
  )
).values

export const completeNotification = () => structuredClone(happyPathValues)

/** A complete notification whose main reason for import is `reasonForImport`:
 * `transit`, `transhipmentOrOnwardTravel` or `temporaryAdmissionHorses`. It
 * holds every follow-up answer that reason asks for. */
export const completeNotificationImportedFor = (reasonForImport) => {
  const followUpAnswersByReason = {
    transit: { portOfExit: 'GB DVR', destinationCountry: 'IE' },
    transhipmentOrOnwardTravel: { destinationCountry: 'IE' },
    temporaryAdmissionHorses: {
      exitDate: { day: '20', month: '12', year: '2026' },
      portOfExit: 'GB DVR'
    }
  }
  const answers = {
    ...completeNotification(),
    reasonForImport,
    ...followUpAnswersByReason[reasonForImport]
  }
  delete answers.purposeInInternalMarket
  return answers
}

/** The names of the live-animals obligations whose answers a copy keeps. */
export const obligationNamesKeptOnCopy = [
  'poApprovedReferenceNumber',
  'countryOfOrigin',
  'countryOfOriginSubdivisionCode',
  'commodityLines',
  'commodityCode',
  'speciesLatinName',
  'speciesCommonName',
  'reasonForImport',
  'purposeInInternalMarket',
  'animalsCertifiedFor',
  'meansOfTransport',
  'placeOfOrigin',
  'consignor',
  'consignee',
  'importer',
  'placeOfDestination'
]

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

export const expectRefusedToNotificationList = (response, request, line) => {
  expect(response).toEqual({ redirect: dashboardPath() })
  expectOneLogged(
    request.logger,
    journeyLineLogged({ level: 'info', ...line, setId: SET_ID })
  )
}
