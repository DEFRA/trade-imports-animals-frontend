import { SET_BASE, SET_ID } from '../../../../set.js'
import { describe, expect, it } from 'vitest'

import { records } from '../../../../../../engine/persistence/records.js'
import { assembleFulfilments } from '../../../../../../bridge/assemble-fulfilments.js'
import { describeNotificationList } from '../../../../../../shared/notification-list/test-support.js'
import { journeyRequest, stubH } from '../../../../../../engine/test-support.js'
import { startStubModeServer } from '../../../../../../../common/test-helpers/stub-mode-server.js'
import { useDefaultSetContext } from '../../../../../../../common/test-helpers/use-default-set-context.js'
import { CATTLE_CODE } from '../../../../services/commodities/rules.js'

import { routes } from './controller.js'

const ORIGIN_SLUG = 'origin'

useDefaultSetContext()

describeNotificationList({
  routes,
  setBase: SET_BASE,
  setId: SET_ID,
  firstPageSlug: ORIGIN_SLUG
})

describe('live animals dashboard', () => {
  it('Should show the origin country by name and the commodity as the first line CN code', async () => {
    const draft = await records.create()
    await records.replaceFulfilment(
      draft.journeyId,
      assembleFulfilments({
        countryOfOrigin: 'FR',
        arrivalDateAtPort: { day: '5', month: '3', year: '2026' },
        consignor: { name: 'Consignor Ltd' },
        consignee: { name: 'Consignee Ltd' },
        commodityLines: [{ commodityCode: CATTLE_CODE }]
      })
    )
    const request = journeyRequest(undefined, {
      knownJourneyIds: [draft.journeyId]
    })
    const h = stubH(request)

    await routes
      .find((route) => route.method === 'GET' && route.path === '/')
      .handler(request, h)

    expect(h.captured.view.context.notificationRows[0]).toMatchObject({
      commodity: CATTLE_CODE,
      origin: 'France',
      arrival: '5 Mar 2026',
      consignor: 'Consignor Ltd',
      consignee: 'Consignee Ltd'
    })
  })

  it('Should send a request with no session at the start entry to sign in', async () => {
    const startUrl = `${SET_BASE}/start`
    const { server, stop } = await startStubModeServer()

    const response = await server.inject({
      method: 'GET',
      url: startUrl
    })
    await stop()

    expect(response.statusCode).toBe(302)
    expect(response.headers.location).toBe(
      `/auth/sign-in?redirect=${encodeURIComponent(startUrl)}`
    )
  })
})
