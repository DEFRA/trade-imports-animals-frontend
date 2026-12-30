import { describe, expect, it } from 'vitest'

import { addressHandshakeTokensCookie } from '../../../../../../engine/persistence/session.js'
import {
  expectOneLogged,
  journeyLineLogged,
  recordingH,
  journeyRequest
} from '../../../../../../engine/test-support.js'
import { useInsFrontendBaseUrl } from '../../../../../../../common/test-helpers/use-ins-frontend-base-url.js'
import { consignor as consignorObligation } from '../../../../obligations/index.js'
import { partyOf } from './parties.js'
import {
  issueInsAddAddressUrl,
  setAddedAddressBanner,
  takeAddedAddressBanner
} from './ins-handshake.js'
import { addedAddressBannerState } from './test-support.js'

const notificationId = 'notification-123'

describe('ins-handshake', () => {
  const setInsFrontendBaseUrl = useInsFrontendBaseUrl()

  it('issues a handshake token, stores it in the tokens cookie and returns the INS add URL carrying it and the germinal products journey type', () => {
    setInsFrontendBaseUrl('http://localhost:3002/')
    const h = recordingH()
    const request = journeyRequest(notificationId)

    const url = issueInsAddAddressUrl(request, h, {
      notificationId,
      party: partyOf('consignor')
    })

    expect(url).toMatch(
      new RegExp(
        `^http://localhost:3002/address-book/add\\?journey-type=gbn-ag-germinal-products&notification-id=${notificationId}&fulfilment-id=`
      )
    )
    expect(url).toContain(`fulfilment-id=${consignorObligation.id}`)
    expect(url).toContain('handshake-token=')
    expect(h.cookies[addressHandshakeTokensCookie()]).toBeDefined()
    expect(
      h.cookies[addressHandshakeTokensCookie()][consignorObligation.id]
    ).toMatch(/^[0-9a-f]{32}$/)
  })

  it('stores the added address name in the banner cookie', () => {
    const h = recordingH()

    setAddedAddressBanner(h, 'New Farm')

    expect(h.cookies).toEqual(addedAddressBannerState('New Farm'))
  })

  it('takes the added address banner from the request and unstates its cookie', () => {
    const h = recordingH()
    const state = addedAddressBannerState('ABC Farms Ltd')
    Object.assign(h.cookies, state)
    const request = journeyRequest(notificationId, { state })

    expect(takeAddedAddressBanner(request, h)).toEqual({
      titleText: 'Success',
      text: 'ABC Farms Ltd address added to your address book'
    })
    expect(h.cookies).toEqual({})
  })

  it('names the address as it is stored, even when it holds a replacement pattern', () => {
    const request = journeyRequest(notificationId, {
      state: addedAddressBannerState('Fish $& Chips')
    })

    expect(takeAddedAddressBanner(request, recordingH()).text).toBe(
      'Fish $& Chips address added to your address book'
    )
  })

  it('takes no banner when the request holds no banner cookie', () => {
    const request = journeyRequest(notificationId)

    expect(takeAddedAddressBanner(request, recordingH())).toBeNull()
  })

  it('returns undefined and warns with the party id and germinal products journey type when the party has no fulfilment mapping', () => {
    const h = recordingH()
    const request = journeyRequest(notificationId)

    expect(
      issueInsAddAddressUrl(request, h, {
        notificationId,
        party: { id: 'unknown-party' }
      })
    ).toBeUndefined()
    expectOneLogged(
      request.logger,
      journeyLineLogged({
        level: 'warn',
        message:
          'No address book fulfilment id for party, add-address hand-off not offered',
        journeyId: notificationId,
        journeyType: 'gbn-ag-germinal-products',
        partyId: 'unknown-party'
      })
    )
  })
})
