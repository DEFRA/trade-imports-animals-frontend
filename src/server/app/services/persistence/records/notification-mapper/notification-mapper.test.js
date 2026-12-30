import { describe, expect, test } from 'vitest'
import { assembleFulfilments } from '../../../../bridge/assemble-fulfilments.js'
import { commoditiesFromLines } from './mapper-a/commodity.js'
import { fulfilmentToNotification } from './index.js'
import {
  BISON_BISON,
  BOS_TAURUS,
  FELIS_CATUS,
  GALLUS_GALLUS,
  HATCHING_EGGS_CODE,
  OSTRICHES_CODE,
  PARROTS_CODE,
  PHASIANIDAE,
  POULTRY_DAY_OLD_CHICKS_CODE,
  PSITTACIFORMES,
  STRUTHIO
} from '../../../../sets/live-animals/journeys/linear/features/commodities/search/test-support.js'
import {
  CATTLE_CODE,
  OTHER_LIVE_MAMMALS_CODE
} from '../../../../sets/live-animals/services/commodities/rules.js'

const LEG_RING = 'GB2026-001234'

const address = (name, line1) => ({
  name,
  address: { addressLine1: line1, postcode: 'AB1 2CD' }
})

const referenceNumber = 'GBN-AG-26-ABC123'
const ORIGIN_FARM_LINE1 = '1 Farm Lane'
const LIVE_BOVINE_DESCRIPTION = 'Live bovine animals'
const DOMESTIC_CATTLE = 'Domestic Cattle'
const DOMESTIC_CAT = 'Domestic Cat'
const PORT_OF_ENTRY = 'GB ABD'
const ARRIVAL_DATE_ISO = '2026-12-12'
const TRANSPORTER_NAME = 'Transporter Co'
const currentNotificationFrom = (answers) =>
  fulfilmentToNotification(
    assembleFulfilments(answers),
    answers.referenceNumber ?? referenceNumber
  )

const mappedAnswers = () => ({
  referenceNumber: 'GBN-AG-26-ABC123',
  countryOfOrigin: 'FR',
  regionOfOriginCodeRequirement: 'Yes',
  internalReferenceNumber: 'Imports456GB',
  animalsCertifiedFor: 'Further keeping',
  containsUnweanedAnimals: 'No',
  reasonForImport: 'Internal market',
  placeOfOrigin: address('Origin Farm', '1 Farm Road'),
  consignor: address('Consignor Ltd', '2 Depot Road'),
  consignee: address('Consignee Ltd', '3 Dock Street'),
  importer: address('Importer Ltd', '4 Port Way'),
  placeOfDestination: address('Destination Farm', '5 Field Lane'),
  commercialTransporter: {
    name: TRANSPORTER_NAME,
    approvalNumber: 'UK/NEWCA/T1/00090953',
    address: { addressLine1: '7 Route One' }
  },
  countyParishHoldingCph: '12/345/6789',
  portOfEntry: PORT_OF_ENTRY,
  arrivalDateAtPort: { day: 12, month: 12, year: 2026 },
  commodityLines: [
    {
      commodityCode: CATTLE_CODE,
      speciesLatinName: BOS_TAURUS,
      speciesCommonName: DOMESTIC_CATTLE,
      numberOfPackages: '5',
      numberOfAnimalsQuantity: '25',
      animalIdentifiers: [
        {
          animalIdentifierEarTag: 'UK123456789012',
          animalIdentifierPassport: 'UK123456789'
        }
      ]
    }
  ]
})

const answersWithGaps = () => ({
  ...mappedAnswers(),
  regionOfOriginCode: 'FR-75',
  purposeInInternalMarket: 'Breeding',
  destinationCountry: 'DE',
  portOfExit: 'GB DVR',
  exitDate: { day: 20, month: 12, year: 2026 },
  transporterType: 'Commercial',
  privateTransporter: address('Jane Private', '9 Private Road'),
  meansOfTransport: 'ROAD_VEHICLE',
  transportIdentification: 'FR-892-LK',
  transportDocumentReference: 'CMR-2026-884721',
  transitedCountries: ['France', 'Belgium'],
  declaration: ['confirmed'],
  documents: [
    {
      accompanyingDocumentType: 'ITAHC',
      accompanyingDocumentAttachmentType: 'PDF',
      accompanyingDocumentReference: 'GBHC1234567890',
      accompanyingDocumentDateOfIssue: '2025-12-12'
    }
  ],
  commodityLines: [
    {
      commodityCode: CATTLE_CODE,
      speciesLatinName: BOS_TAURUS,
      speciesCommonName: DOMESTIC_CATTLE,
      numberOfPackages: '5',
      numberOfAnimalsQuantity: '25',
      animalIdentifiers: [
        {
          animalIdentifierEarTag: 'UK123456789012',
          animalIdentifierPassport: 'UK123456789',
          animalIdentifierMicrochip: '900123456789012',
          animalIdentifierTattoo: 'AB1234',
          horseName: 'Dobbin',
          permanentAddressOrigin: 'newAddress',
          permanentAddress: {
            name: 'Owner',
            phone: '01234 567890',
            email: 'owner@example.com',
            address: {
              addressLine1: ORIGIN_FARM_LINE1,
              postcode: 'AB1 2CD',
              countryCode: 'FR'
            }
          }
        },
        {
          animalIdentifierEarTag: 'UK000000000099',
          animalIdentifierPassport: 'UK000000099'
        }
      ]
    }
  ]
})

const groupedLines = () => [
  {
    commodityCode: CATTLE_CODE,
    speciesLatinName: BOS_TAURUS,
    numberOfPackages: '5',
    numberOfAnimalsQuantity: '25',
    animalIdentifiers: [{ animalIdentifierEarTag: 'UK123456789012' }]
  },
  {
    commodityCode: CATTLE_CODE,
    speciesLatinName: BISON_BISON,
    numberOfPackages: '2',
    numberOfAnimalsQuantity: '10',
    animalIdentifiers: [{ animalIdentifierEarTag: 'UK000000000001' }]
  },
  {
    commodityCode: OTHER_LIVE_MAMMALS_CODE,
    speciesLatinName: FELIS_CATUS,
    speciesCommonName: DOMESTIC_CAT,
    numberOfPackages: '1',
    numberOfAnimalsQuantity: '2',
    animalIdentifiers: [
      {
        animalIdentifierPassport: 'UK-CAT-1',
        animalIdentifierMicrochip: '900987654321098'
      }
    ]
  }
]

describe('Mapper A — backend notification', () => {
  test('Should reshape per-species lines into the fixed backend commodity shape', () => {
    const { commodities } = currentNotificationFrom(mappedAnswers())
    expect(commodities).toEqual([
      {
        name: 'Cattle',
        commodityCode: '0102',
        description: LIVE_BOVINE_DESCRIPTION,
        totalNoOfAnimals: '25',
        totalNoOfPackages: '5',
        species: [
          {
            value: BOS_TAURUS,
            text: BOS_TAURUS,
            commonName: DOMESTIC_CATTLE,
            noOfAnimals: '25',
            noOfPackages: '5',
            earTag: 'UK123456789012',
            passport: 'UK123456789',
            animalIdentifiers: [
              {
                answers: { EAR_TAG: 'UK123456789012', PASSPORT: 'UK123456789' }
              }
            ]
          }
        ]
      }
    ])
  })

  test('Should place every storable answer in its skeleton field home', () => {
    const notification = currentNotificationFrom({
      ...mappedAnswers(),
      transporterType: 'Commercial'
    })

    expect(notification.origin).toEqual({
      countryCode: 'FR',
      requiresRegionCode: 'Yes',
      internalReference: 'Imports456GB'
    })
    expect(notification.additionalDetails).toEqual({
      certifiedFor: 'Further keeping',
      unweanedAnimals: 'No'
    })
    expect(notification.reasonForImport).toBe('Internal market')
    expect(notification.placeOfOrigin).toEqual(
      address('Origin Farm', '1 Farm Road')
    )
    expect(notification.consignor).toEqual(
      address('Consignor Ltd', '2 Depot Road')
    )
    expect(notification.consignee).toEqual(
      address('Consignee Ltd', '3 Dock Street')
    )
    expect(notification.importer).toEqual(address('Importer Ltd', '4 Port Way'))
    expect(notification.destination).toEqual(
      address('Destination Farm', '5 Field Lane')
    )
    expect(notification.cphNumber).toBe('12/345/6789')
    expect(notification.transport.portOfEntry).toBe(PORT_OF_ENTRY)
    expect(notification.transport.arrivalDate).toBe(ARRIVAL_DATE_ISO)
    expect(notification.transport.transporter).toEqual({
      name: TRANSPORTER_NAME,
      approvalNumber: 'UK/NEWCA/T1/00090953',
      address: { addressLine1: '7 Route One' },
      type: 'Commercial'
    })
    expect(notification.commodities[0].species[0]).toEqual({
      value: BOS_TAURUS,
      text: BOS_TAURUS,
      commonName: DOMESTIC_CATTLE,
      noOfAnimals: '25',
      noOfPackages: '5',
      earTag: 'UK123456789012',
      passport: 'UK123456789',
      animalIdentifiers: [
        { answers: { EAR_TAG: 'UK123456789012', PASSPORT: 'UK123456789' } }
      ]
    })
  })

  test('Should send the arrival date parts as YYYY-MM-DD, with no time and no offset', () => {
    expect(currentNotificationFrom(mappedAnswers()).transport.arrivalDate).toBe(
      ARRIVAL_DATE_ISO
    )
  })

  test('Should leave a date-only field out when the day, month and year are all blank', () => {
    const blankDate = { day: '', month: '', year: '' }

    const notification = currentNotificationFrom({
      ...answersWithGaps(),
      arrivalDateAtPort: blankDate,
      exitDate: blankDate
    })

    expect('arrivalDate' in notification.transport).toBe(false)
    expect('exitDate' in notification).toBe(false)
  })

  test('Should map a country of origin subdivision to parent country and subdivision code', () => {
    const notification = currentNotificationFrom({
      ...mappedAnswers(),
      countryOfOrigin: 'ES-CN',
      countryOfOriginSubdivisionCode: 'ES-CN'
    })

    expect(notification.origin.countryCode).toBe('ES')
    expect(notification.origin.countrySubdivisionCode).toBe('ES-CN')
  })

  test('Should map region, internal-market purpose, destination, exit and transport details and leave out purpose, declaration and documents', () => {
    const notification = currentNotificationFrom(answersWithGaps())

    expect(Object.keys(notification).sort()).toEqual([
      'additionalDetails',
      'commodities',
      'consignee',
      'consignor',
      'cphNumber',
      'destination',
      'destinationCountry',
      'exitDate',
      'importer',
      'origin',
      'placeOfOrigin',
      'portOfExit',
      'purposeInInternalMarket',
      'reasonForImport',
      'referenceNumber',
      'transport'
    ])
    expect(notification.origin).toEqual({
      countryCode: 'FR',
      requiresRegionCode: 'Yes',
      regionOfOriginCode: 'FR-75',
      internalReference: 'Imports456GB'
    })
    expect(notification.purposeInInternalMarket).toBe('Breeding')
    expect(notification.destinationCountry).toBe('DE')
    expect(notification.portOfExit).toBe('GB DVR')
    expect(notification.exitDate).toBe('2026-12-20')
    expect(notification.transport).toEqual({
      portOfEntry: PORT_OF_ENTRY,
      arrivalDate: ARRIVAL_DATE_ISO,
      transporter: expect.objectContaining({ name: TRANSPORTER_NAME }),
      meansOfTransport: 'ROAD_VEHICLE',
      transportIdentification: 'FR-892-LK',
      transportDocumentReference: 'CMR-2026-884721',
      transitedCountries: ['France', 'Belgium']
    })
    expect(notification.commodities[0].commodityCode).toBe('0102')
    expect(notification.commodities[0].name).toBe('Cattle')
  })
})

describe('Mapper A — the largest number of animals', () => {
  test('Should send a species line of 9223372036854775807 animals, and its commodity total, as exactly those digits', () => {
    const { commodities } = currentNotificationFrom({
      commodityLines: [
        {
          commodityCode: CATTLE_CODE,
          speciesLatinName: BOS_TAURUS,
          numberOfAnimalsQuantity: '9223372036854775807'
        }
      ]
    })

    expect(commodities[0].totalNoOfAnimals).toBe('9223372036854775807')
    expect(commodities[0].species[0].noOfAnimals).toBe('9223372036854775807')
  })

  test('Should sum two counts above the largest safe integer exactly', () => {
    const { commodities } = currentNotificationFrom({
      commodityLines: [
        {
          commodityCode: CATTLE_CODE,
          speciesLatinName: BOS_TAURUS,
          numberOfAnimalsQuantity: '9007199254740993'
        },
        {
          commodityCode: CATTLE_CODE,
          speciesLatinName: BISON_BISON,
          numberOfAnimalsQuantity: '9007199254740993'
        }
      ]
    })

    expect(commodities[0].totalNoOfAnimals).toBe('18014398509481986')
  })
})

describe('Mapper A — commodities array from lines', () => {
  test('Should group lines by commodity, keep per-species counts and sum the complement totals', () => {
    const { commodities } = currentNotificationFrom({
      commodityLines: groupedLines()
    })
    expect(commodities).toHaveLength(2)

    const [cattle, cat] = commodities
    expect(cattle.name).toBe('Cattle')
    expect(cattle.commodityCode).toBe('0102')
    expect(cat.name).toBe(DOMESTIC_CAT)
    expect(cat.commodityCode).toBe('01061900')
    expect(cattle.totalNoOfAnimals).toBe('35')
    expect(cattle.totalNoOfPackages).toBe('7')
    expect(cattle.species.map((entry) => entry.value)).toEqual([
      BOS_TAURUS,
      BISON_BISON
    ])
    expect(cattle.species.map((entry) => entry.noOfAnimals)).toEqual([
      '25',
      '10'
    ])
    expect(cat.totalNoOfAnimals).toBe('2')
    expect(cat.species).toEqual([
      {
        value: FELIS_CATUS,
        text: FELIS_CATUS,
        commonName: DOMESTIC_CAT,
        noOfAnimals: '2',
        noOfPackages: '1',
        passport: 'UK-CAT-1',
        microchip: '900987654321098',
        animalIdentifiers: [
          { answers: { PASSPORT: 'UK-CAT-1', MICROCHIP: '900987654321098' } }
        ]
      }
    ])
  })

  test('Should map MDM commodity search lines with code, latin name and common name', () => {
    expect(
      commoditiesFromLines([
        {
          commodityCode: '0102',
          speciesLatinName: BOS_TAURUS,
          speciesCommonName: DOMESTIC_CATTLE,
          numberOfPackages: '1',
          numberOfAnimalsQuantity: '1',
          animalIdentifiers: [{ animalIdentifierEarTag: 'UK1' }]
        }
      ])
    ).toEqual([
      {
        name: 'Cattle',
        commodityCode: '0102',
        description: LIVE_BOVINE_DESCRIPTION,
        totalNoOfAnimals: '1',
        totalNoOfPackages: '1',
        species: [
          {
            value: BOS_TAURUS,
            text: BOS_TAURUS,
            commonName: DOMESTIC_CATTLE,
            noOfAnimals: '1',
            noOfPackages: '1',
            earTag: 'UK1',
            animalIdentifiers: [{ answers: { EAR_TAG: 'UK1' } }]
          }
        ]
      }
    ])
  })
})

describe('Mapper A — per-unit animal identifiers', () => {
  test('Should keep earTag, passport and microchip scalars first-unit-only, while animalIdentifiers carries every unit including tattoo, horse name and the translated permanent address', () => {
    const notification = currentNotificationFrom(answersWithGaps())
    const species = notification.commodities[0].species[0]

    expect(species).toEqual({
      value: BOS_TAURUS,
      text: BOS_TAURUS,
      commonName: DOMESTIC_CATTLE,
      noOfAnimals: '25',
      noOfPackages: '5',
      earTag: 'UK123456789012',
      passport: 'UK123456789',
      microchip: '900123456789012',
      animalIdentifiers: [
        expect.objectContaining({
          answers: {
            EAR_TAG: 'UK123456789012',
            PASSPORT: 'UK123456789',
            MICROCHIP: '900123456789012',
            TATTOO: 'AB1234'
          },
          horseName: 'Dobbin',
          permanentAddress: expect.objectContaining({
            name: 'Owner',
            phone: '01234 567890',
            email: 'owner@example.com',
            address: expect.objectContaining({
              addressLine1: ORIGIN_FARM_LINE1,
              postcode: 'AB1 2CD',
              countryCode: 'FR'
            })
          })
        }),
        {
          answers: {
            EAR_TAG: 'UK000000000099',
            PASSPORT: 'UK000000099'
          }
        }
      ]
    })
  })
})

describe('Mapper A — the four kinds of answer the mapping asks of each animal', () => {
  test('Should carry every identifier, the classification and the hatching date as an ISO date onto the species entry', () => {
    const notification = currentNotificationFrom({
      commodityLines: [
        {
          commodityCode: POULTRY_DAY_OLD_CHICKS_CODE,
          speciesLatinName: GALLUS_GALLUS,
          speciesCommonName: 'Chicken',
          numberOfAnimalsQuantity: '1',
          animalIdentifiers: [
            {
              animalIdentifierFlockId: 'FLOCK-2026-001',
              animalIdentifierClassification: 'LAYING_PULLETS',
              animalIdentifierHatchingDate: {
                day: '27',
                month: '3',
                year: '2026'
              },
              description: 'Brown feathered',
              identificationDetails: 'Hatchery batch 12'
            }
          ]
        }
      ]
    })

    expect(notification.commodities[0].species[0].animalIdentifiers).toEqual([
      {
        answers: {
          FLOCK_ID: 'FLOCK-2026-001',
          CLASSIFICATION: 'LAYING_PULLETS',
          DESCRIPTION: 'Brown feathered',
          IDENTIFICATION_DETAILS: 'Hatchery batch 12',
          HATCHING_DATE: '2026-03-27'
        }
      }
    ])
  })

  test("Should carry a hatching-egg line's marks, batch number and three dates onto the species entry", () => {
    const notification = currentNotificationFrom({
      commodityLines: [
        {
          commodityCode: HATCHING_EGGS_CODE,
          speciesLatinName: PHASIANIDAE,
          speciesCommonName: 'Pheasants & Partridges',
          numberOfAnimalsQuantity: '1',
          animalIdentifiers: [
            {
              animalIdentifierClassification: 'FERTILIZED_EGGS',
              eggMark: 'EGG-2026-001',
              identificationMark: 'MARK-2026-001',
              batchNumber: 'BATCH-2026-001',
              description: 'Brown shelled',
              animalIdentifierCollectionDate: {
                day: '1',
                month: '3',
                year: '2026'
              },
              animalIdentifierProductionDate: {
                day: '2',
                month: '3',
                year: '2026'
              },
              animalIdentifierHatchingDate: {
                day: '27',
                month: '3',
                year: '2026'
              }
            }
          ]
        }
      ]
    })

    expect(notification.commodities[0].species[0].animalIdentifiers).toEqual([
      {
        answers: {
          CLASSIFICATION: 'FERTILIZED_EGGS',
          EGG_MARK: 'EGG-2026-001',
          IDENTIFICATION_MARK: 'MARK-2026-001',
          BATCH_NUMBER: 'BATCH-2026-001',
          DESCRIPTION: 'Brown shelled',
          COLLECTION_DATE: '2026-03-01',
          PRODUCTION_DATE: '2026-03-02',
          HATCHING_DATE: '2026-03-27'
        }
      }
    ])
  })

  test("Should carry a parrot line's description onto the species entry", () => {
    const notification = currentNotificationFrom({
      commodityLines: [
        {
          commodityCode: PARROTS_CODE,
          speciesLatinName: PSITTACIFORMES,
          speciesCommonName: 'Parrots',
          numberOfAnimalsQuantity: '1',
          animalIdentifiers: [
            {
              animalIdentifierMicrochip: '900123456789012',
              animalIdentifierLegRing: LEG_RING,
              description: 'Grey with red tail feathers'
            }
          ]
        }
      ]
    })

    expect(notification.commodities[0].species[0].animalIdentifiers).toEqual([
      {
        answers: {
          MICROCHIP: '900123456789012',
          LEG_RING,
          DESCRIPTION: 'Grey with red tail feathers'
        }
      }
    ])
  })

  test('Should carry the identifiers only the mapping now asks for onto the species entry', () => {
    const notification = currentNotificationFrom({
      commodityLines: [
        {
          commodityCode: OSTRICHES_CODE,
          speciesLatinName: STRUTHIO,
          speciesCommonName: 'Ostriches',
          numberOfAnimalsQuantity: '1',
          animalIdentifiers: [
            {
              animalIdentifierMicrochip: '900123456789012',
              animalIdentifierLegRing: LEG_RING,
              animalIdentifierMarkClip: 'CLIP-7',
              animalIdentifierUniqueCode: 'UNIQ-9'
            }
          ]
        }
      ]
    })

    expect(notification.commodities[0].species[0].animalIdentifiers).toEqual([
      {
        answers: {
          MICROCHIP: '900123456789012',
          LEG_RING,
          MARK_CLIP: 'CLIP-7',
          UNIQUE_CODE: 'UNIQ-9'
        }
      }
    ])
  })

  test('Should leave a blank hatching date off the species entry altogether', () => {
    const notification = currentNotificationFrom({
      commodityLines: [
        {
          commodityCode: POULTRY_DAY_OLD_CHICKS_CODE,
          speciesLatinName: GALLUS_GALLUS,
          speciesCommonName: 'Chicken',
          numberOfAnimalsQuantity: '1',
          animalIdentifiers: [
            {
              animalIdentifierFlockId: 'FLOCK-2026-002',
              animalIdentifierHatchingDate: { day: '', month: '', year: '' }
            }
          ]
        }
      ]
    })
    const [unit] = notification.commodities[0].species[0].animalIdentifiers

    expect(unit).not.toHaveProperty('hatchingDate')
  })

  test('Should carry a cattle line’s identification number onto the species entry', () => {
    const notification = currentNotificationFrom({
      commodityLines: [
        {
          commodityCode: CATTLE_CODE,
          speciesLatinName: BOS_TAURUS,
          speciesCommonName: DOMESTIC_CATTLE,
          numberOfAnimalsQuantity: '1',
          animalIdentifiers: [
            {
              animalIdentifierEarTag: 'UK1',
              animalIdentifierIdentificationNumber: 'ID-0001'
            }
          ]
        }
      ]
    })

    expect(notification.commodities[0].species[0].animalIdentifiers).toEqual([
      { answers: { EAR_TAG: 'UK1', IDENTIFICATION_NUMBER: 'ID-0001' } }
    ])
  })
})

describe('Mapper A — per-unit permanent addresses', () => {
  test('Should carry no record of which option the trader chose for a permanent address', () => {
    const notification = currentNotificationFrom(answersWithGaps())
    const [firstUnit] = notification.commodities[0].species[0].animalIdentifiers

    expect(firstUnit.permanentAddress).not.toHaveProperty(
      'permanentAddressOrigin'
    )
    expect(firstUnit).not.toHaveProperty('permanentAddressOrigin')
  })

  test('Should carry a unit identified only by its microchip onto the species entry', () => {
    const notification = currentNotificationFrom({
      commodityLines: [
        {
          commodityCode: OTHER_LIVE_MAMMALS_CODE,
          speciesLatinName: FELIS_CATUS,
          speciesCommonName: DOMESTIC_CAT,
          numberOfPackages: '1',
          numberOfAnimalsQuantity: '2',
          animalIdentifiers: [{ animalIdentifierMicrochip: '900987654321098' }]
        }
      ]
    })

    expect(notification.commodities[0].species[0]).toEqual({
      value: FELIS_CATUS,
      text: FELIS_CATUS,
      commonName: DOMESTIC_CAT,
      noOfAnimals: '2',
      noOfPackages: '1',
      microchip: '900987654321098',
      animalIdentifiers: [{ answers: { MICROCHIP: '900987654321098' } }]
    })
  })

  test('Should carry a unit holding only the two free-text fallback answers onto the species entry', () => {
    const notification = currentNotificationFrom({
      commodityLines: [
        {
          commodityCode: OSTRICHES_CODE,
          speciesLatinName: STRUTHIO,
          speciesCommonName: 'Ostriches',
          numberOfPackages: '1',
          numberOfAnimalsQuantity: '40',
          animalIdentifiers: [
            {
              identificationDetails: 'Scar on left wing',
              description: 'Dark plumage'
            }
          ]
        }
      ]
    })

    expect(notification.commodities[0].species[0].animalIdentifiers).toEqual([
      {
        answers: {
          DESCRIPTION: 'Dark plumage',
          IDENTIFICATION_DETAILS: 'Scar on left wing'
        }
      }
    ])
  })

  test('Should keep the scalar earTag/passport as first-unit-only while animalIdentifiers carries every unit', () => {
    const firstUnit = { earTag: 'FIRST-EAR-TAG', passport: 'FIRST-PASSPORT' }
    const secondUnit = { earTag: 'SECOND-EAR-TAG', passport: 'SECOND-PASSPORT' }
    const codedUnit = ({ earTag, passport }) => ({
      answers: { EAR_TAG: earTag, PASSPORT: passport }
    })
    const notification = currentNotificationFrom({
      commodityLines: [
        {
          commodityCode: CATTLE_CODE,
          speciesLatinName: BOS_TAURUS,
          animalIdentifiers: [
            {
              animalIdentifierEarTag: firstUnit.earTag,
              animalIdentifierPassport: firstUnit.passport
            },
            {
              animalIdentifierEarTag: secondUnit.earTag,
              animalIdentifierPassport: secondUnit.passport
            }
          ]
        }
      ]
    })

    const species = notification.commodities[0].species[0]
    expect(species).toMatchObject(firstUnit)
    expect(species.animalIdentifiers).toEqual([
      codedUnit(firstUnit),
      codedUnit(secondUnit)
    ])
  })
})

describe('Mapper A — a commodity line with no animal-identifier unit', () => {
  test('Should map a commodity line that carries no animal-identifier unit', () => {
    const notification = currentNotificationFrom({
      commodityLines: [
        {
          commodityCode: OSTRICHES_CODE,
          speciesLatinName: STRUTHIO,
          speciesCommonName: 'Ostriches',
          numberOfPackages: '1',
          numberOfAnimalsQuantity: '40'
        }
      ]
    })

    expect(notification.commodities[0].species[0]).toEqual({
      value: STRUTHIO,
      text: STRUTHIO,
      commonName: 'Ostriches',
      noOfAnimals: '40',
      noOfPackages: '1'
    })
  })
})

describe('Mapper A — unanswered transport fields', () => {
  test('Should omit transport fields the arrival-details page saved as blank', () => {
    const { transport } = currentNotificationFrom({
      portOfEntry: PORT_OF_ENTRY,
      arrivalDateAtPort: { day: 12, month: 12, year: 2026 },
      meansOfTransport: '',
      transportIdentification: '',
      transportDocumentReference: ''
    })

    expect(transport).toEqual({
      portOfEntry: PORT_OF_ENTRY,
      arrivalDate: ARRIVAL_DATE_ISO
    })
  })
})

test('Mapper A should use the envelope id as the reference number', () => {
  const actual = fulfilmentToNotification(
    assembleFulfilments({
      referenceNumber: 'LEGACY-ANSWERS-REFERENCE',
      poApprovedReferenceNumber: 'SYSTEM-OBLIGATION-REFERENCE'
    }),
    'JOURNEY-ID'
  )

  expect(actual).toEqual({ referenceNumber: 'JOURNEY-ID' })
})

describe('Mapper A — territories leave as their ISO country', () => {
  test('Should send a territory chosen as the destination country as its parent country', () => {
    const notification = currentNotificationFrom({
      ...answersWithGaps(),
      reasonForImport: 'transit',
      destinationCountry: 'ES-CN'
    })

    expect(notification.destinationCountry).toBe('ES')
  })

  test('Should send a country chosen as the destination country unchanged', () => {
    const notification = currentNotificationFrom({
      ...answersWithGaps(),
      reasonForImport: 'transit',
      destinationCountry: 'IE'
    })

    expect(notification.destinationCountry).toBe('IE')
  })

  test('Should send transited territories as their parent countries, each country once, in the order chosen', () => {
    const notification = currentNotificationFrom({
      ...answersWithGaps(),
      transitedCountries: ['ES-CN', 'PT', 'PT-30', 'BE']
    })

    expect(notification.transport.transitedCountries).toEqual([
      'ES',
      'PT',
      'BE'
    ])
  })
})
