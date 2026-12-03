import { SET_BASE, SET_ID } from '../../sets/live-animals/set.js'
import { describe, expect, it } from 'vitest'

import {
  completeNotification,
  driveHandler,
  useStubbedJourney
} from '../../engine/test-support.js'
import { journeySections, journeyTaskRows } from '../../flow/journey-flow.js'
import { dispatchPages } from '../../sets/live-animals/journeys/linear/features/index.js'
import { notificationViewPage } from '../../sets/live-animals/journeys/linear/features/check-answers/page.js'
import { hubPage } from '../../sets/live-animals/journeys/linear/features/hub/page.js'
import { arrivalWindow } from '../../sets/live-animals/journeys/linear/features/transport/port-of-entry/arrival-window.js'
import { formatDateText } from '../../lib/validate/calendar.js'
import { readDateAnswer } from '../kit.js'
import { overviewPageController } from './controller.js'

const bindingCopy = {
  title: 'Overview title',
  statuses: { complete: 'Complete', toDo: 'To do' },
  rows: Object.fromEntries(
    journeyTaskRows().map(({ id }) => [id, { title: `Row ${id}` }])
  ),
  groups: Object.fromEntries(
    journeySections().map(({ id }) => [id, `Group ${id}`])
  )
}

const TOTALS = { quantity: '7' }

const { routes } = overviewPageController({
  copy: bindingCopy,
  view: 'overview-view',
  page: hubPage,
  reviewPage: notificationViewPage,
  commodityTotalsOf: () => TOTALS
})
const getHandler = routes.find((route) => route.method === 'GET').handler

const STALE_PORT = 'GB ZZZ'
const KNOWN_PORT = 'GB ABD'
const arrivalDetailsAnswers = {
  portOfEntry: STALE_PORT,
  arrivalDateAtPort: readDateAnswer(
    { arrivalDateAtPort: formatDateText(arrivalWindow().max) },
    'arrivalDateAtPort'
  ),
  meansOfTransport: 'ROAD_VEHICLE',
  transportIdentification: 'FR-892-LK',
  transportDocumentReference: 'CMR-2026-884721'
}

const rowsOf = (groups) => groups.flatMap((group) => group.items)
const rowOfId = (groups, rowId) =>
  rowsOf(groups).find((item) => item.title.text === `Row ${rowId}`)

describe('overview page controller', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should read To do for a row whose stored answer no longer passes its own page rules, even though every field is present', async () => {
    const result = await driveHandler(getHandler, {
      seed: arrivalDetailsAnswers
    })

    expect(
      rowOfId(result.view.context.groups, 'arrivalDetails').status.tag.text
    ).toBe(bindingCopy.statuses.toDo)
  })

  it('Should read Complete for the same row once its stored port is one the reader still offers', async () => {
    const result = await driveHandler(getHandler, {
      seed: { ...arrivalDetailsAnswers, portOfEntry: KNOWN_PORT }
    })

    expect(
      rowOfId(result.view.context.groups, 'arrivalDetails').status.tag.text
    ).toBe(bindingCopy.statuses.complete)
  })

  it('Should link every task row to its page with exactly the Overview mark added', async () => {
    const result = await driveHandler(getHandler, {
      seed: completeNotification()
    })
    const items = rowsOf(result.view.context.groups)

    expect(items.length).toBeGreaterThan(0)
    for (const item of items) {
      const [pagePathOfRow] = item.href.split('?')
      expect(item.href).toBe(`${pagePathOfRow}?from=overview`)
    }
  })

  it('Should link the review with the Overview mark and the dashboard to the set root', async () => {
    const result = await driveHandler(getHandler, {
      seed: completeNotification()
    })
    const { reviewHref, dashboardHref } = result.view.context

    expect(reviewHref).toMatch(
      new RegExp(`/${notificationViewPage.slug}\\?from=overview$`)
    )
    expect(dashboardHref).toBe(SET_BASE)
  })

  it('Should render with the bound view, copy and commodity totals', async () => {
    const result = await driveHandler(getHandler, {})

    expect(result.view.view).toBe('overview-view')
    expect(result.view.context.heading).toBe(bindingCopy.title)
    expect(result.view.context.commodityTotals).toBe(TOTALS)
  })
})
