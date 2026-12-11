import { describe, expect, test } from 'vitest'

import { assembleFulfilments } from '../../../../bridge/assemble-fulfilments.js'
import { SET_ID } from '../../../../sets/germinal-products/set.js'
import { useGerminalProductsSet } from '../../../../sets/germinal-products/test-support.js'
import { withSetContext } from '../../../../shared/set-context.js'
import { fulfilmentToNotification } from './index.js'

const REFERENCE_NUMBER = 'GBN-AG-26-ABC123'

const germinalCattleLine = {
  commodityCode: '05111000',
  speciesLatinName: 'Bos taurus',
  speciesCommonName: 'Domestic Cattle'
}

const germinalHorseLine = {
  commodityCode: '05119985',
  speciesLatinName: 'Equus caballus',
  speciesCommonName: 'Horse'
}

describe('fulfilmentToNotification for a set that declares the origin, commodity line, import reason and party answers', () => {
  useGerminalProductsSet()

  test('maps the origin answers and leaves every undeclared section out', () => {
    const notification = withSetContext(SET_ID, () =>
      fulfilmentToNotification(
        assembleFulfilments({
          countryOfOrigin: 'FR',
          regionOfOriginCodeRequirement: 'No',
          internalReferenceNumber: 'Imports456GB'
        }),
        REFERENCE_NUMBER
      )
    )

    expect(notification.origin).toEqual({
      countryCode: 'FR',
      requiresRegionCode: 'No',
      internalReference: 'Imports456GB'
    })
    expect(notification.transport).toBeUndefined()
    expect(notification.commodities).toBeUndefined()
  })

  test('maps each of the five party answers onto the notification', () => {
    const party = (name) => ({
      name,
      address: { addressLine1: '1 Farm Lane', postcode: 'AB1 2CD' }
    })
    const notification = withSetContext(SET_ID, () =>
      fulfilmentToNotification(
        assembleFulfilments({
          placeOfOrigin: party('Origin Farm'),
          consignor: party('Consignor Ltd'),
          consignee: party('Consignee Ltd'),
          importer: party('Importer Ltd'),
          placeOfDestination: party('Destination Farm')
        }),
        REFERENCE_NUMBER
      )
    )

    expect(notification.placeOfOrigin).toEqual(party('Origin Farm'))
    expect(notification.consignor).toEqual(party('Consignor Ltd'))
    expect(notification.consignee).toEqual(party('Consignee Ltd'))
    expect(notification.importer).toEqual(party('Importer Ltd'))
    expect(notification.destination).toEqual(party('Destination Farm'))
  })
})

describe('fulfilmentToNotification for a set that declares the commodity line and the import reason', () => {
  useGerminalProductsSet()

  const importReasonOf = ({
    reasonForImport,
    purposeInInternalMarket,
    portOfExit,
    destinationCountry
  }) => ({
    reasonForImport,
    purposeInInternalMarket,
    portOfExit,
    destinationCountry
  })

  const mapped = (answers) =>
    withSetContext(SET_ID, () =>
      fulfilmentToNotification(
        assembleFulfilments({
          commodityLines: [germinalCattleLine],
          ...answers
        }),
        REFERENCE_NUMBER
      )
    )

  test('maps a germinal commodity line and the Internal market reason with its purpose', () => {
    const notification = mapped({
      reasonForImport: 'internalMarket',
      purposeInInternalMarket: 'breeding'
    })

    expect(notification.commodities).toEqual([
      {
        commodityCode: germinalCattleLine.commodityCode,
        name: germinalCattleLine.speciesCommonName,
        species: [
          {
            commonName: germinalCattleLine.speciesCommonName,
            text: germinalCattleLine.speciesLatinName,
            value: germinalCattleLine.speciesLatinName
          }
        ]
      }
    ])
    expect(importReasonOf(notification)).toEqual({
      reasonForImport: 'internalMarket',
      purposeInInternalMarket: 'breeding'
    })
  })

  test('maps each species quantity, packages and total gross weight and the one temperature onto every commodity', () => {
    const notification = mapped({
      commodityLines: [
        {
          ...germinalCattleLine,
          quantity: '40',
          numberOfPackages: '2',
          totalGrossWeight: '24.50'
        },
        {
          ...germinalHorseLine,
          quantity: '7',
          numberOfPackages: '3',
          totalGrossWeight: ''
        }
      ],
      temperature: 'frozen'
    })

    expect(notification.commodities).toEqual([
      {
        commodityCode: germinalCattleLine.commodityCode,
        name: germinalCattleLine.speciesCommonName,
        totalNoOfPackages: '2',
        temperature: 'frozen',
        species: [
          {
            commonName: germinalCattleLine.speciesCommonName,
            text: germinalCattleLine.speciesLatinName,
            value: germinalCattleLine.speciesLatinName,
            noOfPackages: '2',
            quantity: '40',
            totalGrossWeight: '24.50'
          }
        ]
      },
      {
        commodityCode: germinalHorseLine.commodityCode,
        name: germinalHorseLine.speciesCommonName,
        totalNoOfPackages: '3',
        temperature: 'frozen',
        species: [
          {
            commonName: germinalHorseLine.speciesCommonName,
            text: germinalHorseLine.speciesLatinName,
            value: germinalHorseLine.speciesLatinName,
            noOfPackages: '3',
            quantity: '7'
          }
        ]
      }
    ])
  })

  test('Should send an empty noOfPackages and no totalNoOfPackages for a species line whose number of packages was left blank', () => {
    const [commodity] = mapped({
      commodityLines: [
        { ...germinalHorseLine, quantity: '7', numberOfPackages: '' }
      ]
    }).commodities

    expect(Object.keys(commodity).toSorted()).toEqual([
      'commodityCode',
      'name',
      'species'
    ])
    expect(commodity.species[0].noOfPackages).toBe('')
  })

  test('Should send the donor, the identification mark and both dates as YYYY-MM-DD on a species line that holds them', () => {
    const [commodity] = mapped({
      commodityLines: [
        {
          ...germinalCattleLine,
          quantity: '40',
          donorNameOrId: 'Donor-7731',
          collectionDate: { day: '27', month: '3', year: '2026' },
          productionDate: { day: '2', month: '4', year: '2026' },
          identificationMark: 'MARK-5521'
        }
      ]
    }).commodities

    expect(commodity.species[0]).toMatchObject({
      donorNameOrId: 'Donor-7731',
      collectionDate: '2026-03-27',
      productionDate: '2026-04-02',
      identificationMark: 'MARK-5521'
    })
  })

  test('Should send none of the four identification answers for a species line that holds none, or a date that is not a real day', () => {
    const [commodity] = mapped({
      commodityLines: [
        {
          ...germinalCattleLine,
          donorNameOrId: '',
          collectionDate: 'last spring',
          productionDate: { day: '31', month: '2', year: '2026' },
          identificationMark: ''
        }
      ]
    }).commodities

    expect(commodity.species[0]).not.toHaveProperty('donorNameOrId')
    expect(commodity.species[0]).not.toHaveProperty('collectionDate')
    expect(commodity.species[0]).not.toHaveProperty('productionDate')
    expect(commodity.species[0]).not.toHaveProperty('identificationMark')
  })

  test('leaves quantity, total gross weight and temperature off an entry that holds none', () => {
    const [commodity] = mapped({ temperature: '' }).commodities

    expect(commodity).not.toHaveProperty('temperature')
    expect(commodity.species[0]).not.toHaveProperty('quantity')
    expect(commodity.species[0]).not.toHaveProperty('totalGrossWeight')
  })

  test('maps the Transit reason with its port of exit and destination country', () => {
    const notification = mapped({
      reasonForImport: 'transit',
      portOfExit: 'GB DVR',
      destinationCountry: 'IE'
    })

    expect(importReasonOf(notification)).toEqual({
      reasonForImport: 'transit',
      portOfExit: 'GB DVR',
      destinationCountry: 'IE'
    })
  })
})
