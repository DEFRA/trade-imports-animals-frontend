import { useGerminalProductsSet } from '../../../../test-support.js'
import { SET_BASE, SET_ID } from '../../../../set.js'
import { describe, expect, it } from 'vitest'

import { describeNotificationList } from '../../../../../../shared/notification-list/test-support.js'
import { journeyRequest, stubH } from '../../../../../../engine/test-support.js'

import { routes } from './controller.js'

const ORIGIN_SLUG = 'origin'

useGerminalProductsSet()

describeNotificationList({
  routes,
  setBase: SET_BASE,
  setId: SET_ID,
  firstPageSlug: ORIGIN_SLUG
})

describe('germinal products notification list', () => {
  const renderList = async () => {
    const request = journeyRequest()
    const h = stubH(request)
    await routes
      .find((route) => route.method === 'GET' && route.path === '/')
      .handler(request, h)
    return h.captured.view.context
  }

  it('Should head the list with the Dashboard caption and an introduction naming germinal products', async () => {
    const context = await renderList()

    expect(context.caption).toBe('Dashboard')
    expect(context.copy.body).toContain('germinal products')
    expect(context.copy.body).not.toContain('live animals')
  })

  it('Should start notifications and search inside the germinal products set', async () => {
    const context = await renderList()

    expect(context.startAction).toBe(`${SET_BASE}/notifications`)
    expect(context.listAction).toBe(SET_BASE)
  })
})
