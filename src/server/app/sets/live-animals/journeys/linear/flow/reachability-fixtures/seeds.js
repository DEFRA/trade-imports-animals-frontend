import {
  BOS_TAURUS_ROW,
  EQUUS_CABALUS_ROW,
  FELIS_CATUS_ROW,
  GALLUS_GALLUS_ROW,
  HATCHING_EGGS_ROW,
  PSITTACIFORMES_ROW,
  SERPENTES_ROW,
  STRUTHIO_ROW,
  lineOf
} from '../../features/commodities/search/test-support.js'
import { commercialAddress } from '../../../../../../services/transporters/test-support.js'

const UNITED_KINGDOM = 'United Kingdom'

export const submitReadySeed = {
  countryOfOrigin: 'FR',
  regionOfOriginCodeRequirement: 'no',
  reasonForImport: 'internalMarket',
  purposeInInternalMarket: 'breeding',
  animalsCertifiedFor: 'slaughter',
  containsUnweanedAnimals: 'no',
  countyParishHoldingCph: '12/345/6789',
  commodityLines: [
    lineOf(BOS_TAURUS_ROW, {
      numberOfPackages: '5',
      numberOfAnimalsQuantity: '1',
      animalIdentifiers: [{ animalIdentifierEarTag: 'UK123456789012' }]
    })
  ],
  consignor: {
    name: 'Astra Rosales',
    address: {
      addressLine1: '43 East Hague Extension',
      country: 'Switzerland'
    }
  },
  placeOfDestination: {
    name: 'Tech Imports Ltd',
    address: { addressLine1: '643 Main Street', country: UNITED_KINGDOM }
  },
  placeOfOrigin: {
    name: 'Origin Farm',
    address: { addressLine1: '1 Farm Lane', country: 'Ireland' }
  },
  consignee: {
    name: 'British Livestock Ltd',
    address: {
      addressLine1: '10 Market Street',
      country: UNITED_KINGDOM
    }
  },
  importer: {
    name: 'Import Co UK',
    address: { addressLine1: '20 Trade Road', country: UNITED_KINGDOM }
  },
  portOfEntry: 'GB ABD',
  arrivalDateAtPort: { day: '12', month: '12', year: '2026' },
  meansOfTransport: 'AIRPLANE',
  transportIdentification: 'FR-892-LK',
  transportDocumentReference: 'CMR-2026-884721',
  transporterType: 'Commercial',
  commercialTransporter: {
    name: 'García Livestock Transport SL',
    address: commercialAddress,
    approvalNumber: 'ES-T2-45001294'
  },
  declaration: 'confirmed'
}

const withOneLine = (id, row, line) => ({
  id,
  answers: { ...submitReadySeed, commodityLines: [lineOf(row, line)] }
})

const dateParts = (day, month) => ({ day, month, year: '2026' })

const HATCHING_EGG_UNIT = {
  animalIdentifierClassification: 'FERTILIZED_EGGS',
  eggMark: 'EGG-2026-001',
  identificationMark: 'MARK-2026-001',
  batchNumber: 'BATCH-2026-001',
  animalIdentifierCollectionDate: dateParts('1', '3'),
  animalIdentifierProductionDate: dateParts('2', '3'),
  animalIdentifierHatchingDate: dateParts('27', '3')
}

const FLOCK_UNIT = {
  animalIdentifierFlockId: 'FLOCK-2026-001',
  animalIdentifierClassification: 'LAYING_PULLETS',
  animalIdentifierHatchingDate: dateParts('27', '3')
}

const RATITE_UNIT = {
  animalIdentifierLegRing: 'GB2026-001234',
  animalIdentifierMarkClip: 'MARK-001',
  animalIdentifierUniqueCode: 'ANIMAL-001'
}

const DOCUMENT = {
  accompanyingDocumentType: 'ITAHC',
  accompanyingDocumentAttachmentType: 'PDF',
  accompanyingDocumentReference: 'DOC-2026-001',
  accompanyingDocumentDateOfIssue: dateParts('01', '06')
}

export const seedVariants = () => [
  { id: 'base', answers: submitReadySeed },
  withOneLine('horse-line', EQUUS_CABALUS_ROW, {
    numberOfPackages: '2',
    numberOfAnimalsQuantity: '1',
    animalIdentifiers: [{ animalIdentifierPassport: 'GB-2026-0001' }]
  }),
  withOneLine('cat-line', FELIS_CATUS_ROW, {
    numberOfPackages: '1',
    numberOfAnimalsQuantity: '1',
    animalIdentifiers: [{ animalIdentifierPassport: 'GB-2026-0002' }]
  }),
  withOneLine('unidentified-line', SERPENTES_ROW, {
    numberOfAnimalsQuantity: '1',
    animalIdentifiers: [{ identificationDetails: 'Scar on left flank' }]
  }),
  withOneLine('flock-line', GALLUS_GALLUS_ROW, {
    numberOfAnimalsQuantity: '500',
    animalIdentifiers: [FLOCK_UNIT]
  }),
  withOneLine('hatching-egg-line', HATCHING_EGGS_ROW, {
    numberOfAnimalsQuantity: '1000',
    animalIdentifiers: [HATCHING_EGG_UNIT]
  }),
  withOneLine('parrot-line', PSITTACIFORMES_ROW, {
    numberOfAnimalsQuantity: '1',
    animalIdentifiers: [{ description: 'Grey with red tail feathers' }]
  }),
  withOneLine('ratite-line', STRUTHIO_ROW, {
    numberOfAnimalsQuantity: '1',
    animalIdentifiers: [RATITE_UNIT]
  }),
  {
    id: 'with-documents',
    answers: { ...submitReadySeed, documents: [DOCUMENT] }
  }
]
