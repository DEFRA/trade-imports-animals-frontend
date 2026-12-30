import { afterAll, beforeAll, vi } from 'vitest'
import { STUB_BOOK } from '../../../../services/address-book/stub/index.js'
import { answerForInlineParty } from './features/addresses/party-inline.js'
import {
  BOS_TAURUS_ROW,
  lineOf
} from './features/commodities/search/test-support.js'

/**
 * A consignment of commodity lines that already hold animal identifier
 * records, for a page or a test that needs an animal whose commodity and
 * species pair needs a permanent address. Carries the country of origin
 * every page's Save and continue needs before it will open a later page.
 *
 * @param {...{row: object, units: object[], numberOfAnimalsQuantity?: number}} lines
 * one entry per commodity line: `row` is a species row from
 * `search/test-support.js`, `units` its animal identifier records, in
 * order; `numberOfAnimalsQuantity` overrides the count derived from
 * `units.length`, for a line whose count is given while its identifiers are
 * not.
 * @returns {{countryOfOrigin: string, commodityLines: object[]}} the seed.
 */
export const petConsignmentSeed = (...lines) => ({
  countryOfOrigin: 'FR',
  commodityLines: lines.map(({ row, units, numberOfAnimalsQuantity }) =>
    lineOf(row, {
      numberOfAnimalsQuantity: String(numberOfAnimalsQuantity ?? units.length),
      animalIdentifiers: units
    })
  )
})

export const ITAHC_FILENAME = 'itahc-certificate.pdf'
export const TRANSPORTER_ADDRESS_LINE_1 = '43 East Hague Extension'

const addressBookCopyOf = (id) =>
  answerForInlineParty(STUB_BOOK.find((record) => record.id === id))

/** The day the complete-draft answers are dated for: their arrival date is inside its arrival window. */
export const FIXTURE_TODAY = new Date('2026-12-01T09:00:00Z')

/**
 * Sets the clock's date to `FIXTURE_TODAY` for every test in the calling
 * scope, and puts the real clock back after them.
 */
export const useFixtureToday = () => {
  beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(FIXTURE_TODAY)
  })
  afterAll(() => vi.useRealTimers())
}

/**
 * A draft whose every task row is complete and whose every stored answer
 * passes its own rules on `FIXTURE_TODAY`, ready to continue from the review.
 *
 * @returns {object} a fresh copy of the answers.
 */
export const completeDraft = () => ({
  countryOfOrigin: 'FR',
  regionOfOriginCodeRequirement: 'yes',
  regionOfOriginCode: 'FR-75',
  internalReferenceNumber: 'Imports456GB',
  commodityLines: [
    {
      ...BOS_TAURUS_ROW,
      numberOfAnimalsQuantity: '1',
      numberOfPackages: '5',
      animalIdentifiers: [
        {
          animalIdentifierEarTag: 'UK1',
          animalIdentifierPassport: 'UK123456789'
        }
      ]
    }
  ],
  reasonForImport: 'internalMarket',
  purposeInInternalMarket: 'breeding',
  animalsCertifiedFor: 'slaughter',
  containsUnweanedAnimals: 'no',
  documents: [
    {
      accompanyingDocumentType: 'VETERINARY_HEALTH_CERTIFICATE',
      accompanyingDocumentAttachmentType: 'PDF',
      filename: ITAHC_FILENAME,
      accompanyingDocumentReference: 'GBHC1234567890',
      accompanyingDocumentDateOfIssue: { day: '12', month: '12', year: '2025' }
    }
  ],
  placeOfOrigin: addressBookCopyOf('origin-farm'),
  consignor: addressBookCopyOf('astra-rosales'),
  consignee: addressBookCopyOf('british-livestock-ltd'),
  importer: addressBookCopyOf('import-co-uk'),
  placeOfDestination: addressBookCopyOf('tech-imports-ltd'),
  countyParishHoldingCph: '123456789',
  portOfEntry: 'GB ABD',
  arrivalDateAtPort: { day: '12', month: '12', year: '2026' },
  meansOfTransport: 'ROAD_VEHICLE',
  transportIdentification: 'FR-892-LK',
  transportDocumentReference: 'CMR-2026-884721',
  transitedCountries: ['FR', 'BE'],
  transporterType: 'Commercial',
  commercialTransporter: {
    id: 'garcia-livestock-transport',
    name: 'García Livestock Transport SL',
    approvalNumber: 'ES-T2-45001294',
    address: {
      addressLine1: TRANSPORTER_ADDRESS_LINE_1,
      country: 'Switzerland'
    }
  }
})

/**
 * A complete draft holding only the commodity lines given, each with a
 * number of packages.
 *
 * @param {...object} commodityLines the lines, in order.
 * @returns {object} a fresh copy of the answers.
 */
export const completeDraftWithLines = (...commodityLines) => ({
  ...completeDraft(),
  commodityLines: commodityLines.map((line) => ({
    ...line,
    numberOfPackages: '5'
  }))
})
