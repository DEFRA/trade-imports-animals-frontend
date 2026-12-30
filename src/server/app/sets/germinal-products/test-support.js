import { beforeAll, beforeEach } from 'vitest'

import { enterSetContext, registerSetMount } from '../../shared/set-context.js'
import { commercialAddress } from '../../services/transporters/test-support.js'
import { configureSetBindings } from '../../configure-set-bindings.js'
import { germinalProductsBindings } from './set-bindings.js'
import { SET_BASE, SET_ID } from './set.js'

export const useGerminalProductsSet = () => {
  beforeAll(() => {
    registerSetMount(SET_ID, SET_BASE)
    configureSetBindings(SET_ID, germinalProductsBindings)
  })
  beforeEach(() => {
    enterSetContext(SET_ID)
  })
}

export const germinalOriginSaved = {
  countryOfOrigin: 'FR',
  regionOfOriginCodeRequirement: 'no'
}

export const withGerminalOriginSaved = (seed) => ({
  ...germinalOriginSaved,
  ...seed
})

const partyAnswer = (name) => ({ name, address: { countryCode: 'FR' } })

export const germinalPartiesSaved = {
  placeOfOrigin: partyAnswer('Origin Farm'),
  consignor: partyAnswer('Sender Ltd'),
  consignee: partyAnswer('Buyer Ltd'),
  importer: partyAnswer('Importer Ltd'),
  placeOfDestination: partyAnswer('Destination Yard')
}

export const germinalBovineLine = {
  commodityCode: '05111000',
  speciesLatinName: 'Bos taurus',
  speciesCommonName: 'Domestic Cattle'
}

/**
 * The answers a page after the commodity questions needs before it opens:
 * the origin and one germinal commodity line.
 */
export const germinalEarlierAnswers = () =>
  withGerminalOriginSaved({ commodityLines: [germinalBovineLine] })

export const FIXTURE_TODAY = new Date('2026-12-01T09:00:00Z')

const germinalTransportSaved = {
  portOfEntry: 'GB ABD',
  arrivalDateAtPort: { day: '12', month: '12', year: '2026' },
  meansOfTransport: 'AIRPLANE',
  transportIdentification: 'FR-892-LK',
  transportDocumentReference: 'CMR-2026-884721',
  transporterType: 'Commercial',
  commercialTransporter: {
    id: 'garcia-livestock-transport',
    name: 'García Livestock Transport SL',
    address: commercialAddress,
    approvalNumber: 'ES-T2-45001294'
  }
}

export const completeGerminalNotification = (commodityLines) => ({
  ...germinalOriginSaved,
  ...germinalPartiesSaved,
  ...germinalTransportSaved,
  animalsCertifiedFor: 'germinal-products',
  reasonForImport: 'internalMarket',
  purposeInInternalMarket: 'breeding',
  commodityLines
})

export const identifiedGerminalBovineLine = {
  ...germinalBovineLine,
  quantity: '12',
  totalGrossWeight: '12.5',
  numberOfPackages: '3',
  donorNameOrId: 'Donor 7',
  collectionDate: { day: '27', month: '3', year: '2026' }
}
