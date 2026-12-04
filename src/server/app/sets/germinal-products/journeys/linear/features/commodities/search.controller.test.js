import {
  germinalOriginSaved,
  useGerminalProductsSet
} from '../../../../test-support.js'
import { SET_ID } from '../../../../set.js'
import { describe, expect, it } from 'vitest'

import {
  driveHandler,
  fetchMock,
  postHandlerEndingWith,
  postHandlerOf,
  useReferenceDataServing,
  useStubbedJourney,
  withFlowOnlyAnswers
} from '../../../../../../engine/test-support.js'
import { pagePath } from '../../../../../../shared/paths.js'
import { withTrail } from '../../../../../../shared/kit.js'
import { lineKey } from './search/selection/line-key.js'
import { STORED_SEARCH_ROWS } from './search/selection/rows.js'
import { dispatchPages } from '../index.js'

import * as search from './search.controller.js'
import { BOS_TAURUS_ROW, GERMINAL_CATTLE_CODE } from './test-support.js'

const get = search.routes.find((route) => route.method === 'GET').handler
const post = postHandlerOf(search)
const postResults = postHandlerEndingWith(search, '/commodities/results')

const BOS_TAURUS_KEY = lineKey(BOS_TAURUS_ROW)

const searchFor = (commoditySearch) =>
  driveHandler(post, {
    payload: { action: 'search', commoditySearch }
  })

const groupCodesOf = (result) =>
  result.view.context.results.commodityGroups.map((group) => group.legendHtml)

useGerminalProductsSet()
useStubbedJourney(SET_ID, dispatchPages)

describe('GET commodities — the germinal copy of the page', () => {
  it('Should word the inset for health certificates and the hint for semen, ova or embryos', async () => {
    const { view } = await driveHandler(get)

    expect(view.context.copy.inset).toBe(
      'You must submit a separate notification for every single health certificate. You must also submit a notification for goods that do not need an health certificate.'
    )
    expect(view.context.copy.searchHint).toBe(
      'You can search for semen, ova or embryos, or by common name (for example, cattle), Latin name (Bos taurus) or commodity code (05119985).'
    )
  })
})

describe('POST commodities — the germinal search', () => {
  it('Should list the germinal groups for cattle and no live-animal group', async () => {
    const result = await searchFor('cattle')

    expect(groupCodesOf(result)).toEqual(['05111000', '05119985'])
  })

  it('Should list the germinal species found by a code searched for', async () => {
    const result = await searchFor(GERMINAL_CATTLE_CODE)

    expect(
      result.view.context.results.commodityGroups.flatMap((group) =>
        group.items.map((item) => item.value)
      )
    ).toEqual([
      '05111000|Bison bison',
      BOS_TAURUS_KEY,
      '05111000|Bubalus bubalis'
    ])
  })

  it('Should refresh only the results from the results route', async () => {
    const result = await driveHandler(postResults, {
      payload: { action: 'search', commoditySearch: 'cattle' }
    })

    expect(result.view.view).toBe(
      'germinal-products/journeys/linear/features/commodities/search/search-results'
    )
  })
})

describe('POST commodities — the germinal search asks reference data', () => {
  const serveReferenceData = useReferenceDataServing()

  it('Should ask the germinal search path of reference data, not the live one', async () => {
    serveReferenceData({ total: 0, page: 0, size: 100, groups: [] })

    await searchFor('cattle')

    const url = new URL(fetchMock.requests()[0].url)
    expect(url.pathname).toBe('/commodities/germinal')
    expect(url.searchParams.get('q')).toBe('cattle')
  })
})

describe('POST commodities — saving', () => {
  it('Should refuse a save with nothing chosen and say Select a commodity', async () => {
    const result = await driveHandler(post, { payload: {} })

    expect(result.response.statusCode).toBe(400)
    expect(result.view.context.errors.commoditySearch).toBe(
      'Select a commodity'
    )
    expect(result.after).toEqual(result.before)
  })

  it('Should refuse Save and return to overview with nothing chosen, say Select a commodity and save nothing', async () => {
    const result = await driveHandler(post, { payload: { exit: 'hub' } })

    expect(result.response.statusCode).toBe(400)
    expect(result.view.context.errors.commoditySearch).toBe(
      'Select a commodity'
    )
    expect(result.after).toEqual(result.before)
  })

  it('Should save a chosen germinal row as a line of its code, Latin name and common name alone', async () => {
    const result = await driveHandler(post, {
      payload: { species: BOS_TAURUS_KEY },
      seed: germinalOriginSaved,
      startingFrom: [
        withFlowOnlyAnswers({ [STORED_SEARCH_ROWS]: [BOS_TAURUS_ROW] })
      ]
    })

    expect(result.after.commodityLines).toStrictEqual([BOS_TAURUS_ROW])
  })

  it('Should go on to the main import reason page carrying the commodity page on the trail', async () => {
    const result = await driveHandler(post, {
      payload: { species: BOS_TAURUS_KEY },
      seed: germinalOriginSaved,
      startingFrom: [
        withFlowOnlyAnswers({ [STORED_SEARCH_ROWS]: [BOS_TAURUS_ROW] })
      ]
    })

    expect(result.response.redirect).toBe(
      withTrail(pagePath(result.journeyId, 'import-reason'), ['commodities'])
    )
  })
})
