import { describe, expect, test } from 'vitest'

import { assembleFulfilments } from '../../../../bridge/assemble-fulfilments.js'
import { SET_ID } from '../../../../sets/germinal-products/set.js'
import { useGerminalProductsSet } from '../../../../sets/germinal-products/test-support.js'
import { withSetContext } from '../../../../shared/set-context.js'
import { fulfilmentToNotification } from './index.js'

describe('fulfilmentToNotification for a set that declares origin and the five parties', () => {
  useGerminalProductsSet()

  test('maps the origin answers and leaves every undeclared section out', () => {
    const notification = withSetContext(SET_ID, () =>
      fulfilmentToNotification(
        assembleFulfilments({
          countryOfOrigin: 'FR',
          regionOfOriginCodeRequirement: 'No',
          internalReferenceNumber: 'Imports456GB'
        }),
        'GBN-AG-26-ABC123'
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
        'GBN-AG-26-ABC123'
      )
    )

    expect(notification.placeOfOrigin).toEqual(party('Origin Farm'))
    expect(notification.consignor).toEqual(party('Consignor Ltd'))
    expect(notification.consignee).toEqual(party('Consignee Ltd'))
    expect(notification.importer).toEqual(party('Importer Ltd'))
    expect(notification.destination).toEqual(party('Destination Farm'))
  })
})
