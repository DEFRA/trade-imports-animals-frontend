import { describe, expect, test } from 'vitest'

import { assembleFulfilments } from '../../../../bridge/assemble-fulfilments.js'
import { SET_ID } from '../../../../sets/germinal-products/set.js'
import { useGerminalProductsSet } from '../../../../sets/germinal-products/test-support.js'
import { withSetContext } from '../../../../shared/set-context.js'
import { fulfilmentToNotification } from './index.js'

describe('fulfilmentToNotification for a set that declares only origin', () => {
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
})
