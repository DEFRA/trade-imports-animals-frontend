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
