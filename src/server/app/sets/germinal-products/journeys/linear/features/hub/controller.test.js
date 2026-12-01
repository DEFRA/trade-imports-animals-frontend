import { useGerminalProductsSet } from '../../../../test-support.js'
import { SET_ID } from '../../../../set.js'
import { describe, expect, it } from 'vitest'

import {
  driveHandler,
  useStubbedJourney
} from '../../../../../../engine/test-support.js'
import { dashboardPath } from '../../../../../../shared/paths.js'
import { dispatchPages } from '../index.js'
import { pagePathFrom } from '../../../../../../engine/test-support.js'
import { routes } from './controller.js'
import { copy } from './copy/copy.en.js'

const getHandler = routes.find((route) => route.method === 'GET').handler

const ORIGIN_ROW_TITLE = copy.rows.origin.title

const rowsOf = (groups) => groups.flatMap((group) => group.items)

useGerminalProductsSet()
useStubbedJourney(SET_ID, dispatchPages)

describe('germinal overview', () => {
  it('Should list the origin task alone, in the one numbered section', async () => {
    const { view } = await driveHandler(getHandler)

    expect(view.context.groups.map((group) => group.caption)).toEqual([
      '1. About the consignment'
    ])
    expect(rowsOf(view.context.groups).map((item) => item.title.text)).toEqual([
      ORIGIN_ROW_TITLE
    ])
  })

  it('Should link the origin task to the origin page carrying the overview trail', async () => {
    const { view, journeyId } = await driveHandler(getHandler)

    const [originRow] = rowsOf(view.context.groups)
    expect(originRow.href).toBe(pagePathFrom('overview', journeyId, 'origin'))
  })

  it('Should tag the origin task To do until the country and region question are answered, then Complete', async () => {
    const empty = await driveHandler(getHandler)
    const answered = await driveHandler(getHandler, {
      seed: { countryOfOrigin: 'FR', regionOfOriginCodeRequirement: 'no' }
    })

    expect(rowsOf(empty.view.context.groups)[0].status.tag.text).toBe('To do')
    expect(rowsOf(answered.view.context.groups)[0].status.tag.text).toBe(
      'Complete'
    )
  })

  it('Should return to the dashboard and offer no review link', async () => {
    const { view } = await driveHandler(getHandler)

    expect(view.context.dashboardHref).toBe(dashboardPath())
    expect(view.context.reviewHref).toBeUndefined()
    expect(view.context.heading).toBe('Overview')
  })
})
