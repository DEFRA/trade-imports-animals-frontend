import { useGerminalProductsSet } from '../../../../test-support.js'
import { SET_ID } from '../../../../set.js'
import { beforeEach, describe, expect, it } from 'vitest'

import {
  driveHandler,
  expectBackLinkIsPath,
  getHandlerOf,
  postHandlerOf,
  trailQuery,
  useStubbedJourney
} from '../../../../../../engine/test-support.js'
import { useInsFrontendBaseUrl } from '../../../../../../../common/test-helpers/use-ins-frontend-base-url.js'
import { dispatchPages } from '../index.js'
import {
  dashboardPath,
  hubPath,
  pagePath
} from '../../../../../../shared/paths.js'
import { TRAIL_START, withTrail } from '../../../../../../shared/kit.js'

import * as origin from './controller.js'
import { copy } from './copy/copy.en.js'

const post = postHandlerOf(origin)
const get = getHandlerOf(origin)

const SAVED_ANSWERS = {
  countryOfOrigin: 'FR',
  regionOfOriginCodeRequirement: 'yes',
  regionOfOriginCode: 'FR-75',
  internalReferenceNumber: 'Imports456GB'
}
const FRANCE_PAYLOAD = {
  countryOfOrigin: 'FR',
  regionOfOriginCodeRequirement: 'yes',
  regionOfOriginCodeSuffix: '75',
  internalReferenceNumber: 'Imports456GB'
}

useGerminalProductsSet()
useStubbedJourney(SET_ID, dispatchPages)

describe('POST /origin — the four answers', () => {
  it('Should save the country, the region code requirement, the region code and the internal reference', async () => {
    const result = await driveHandler(post, { payload: FRANCE_PAYLOAD })

    expect(result.after).toMatchObject(SAVED_ANSWERS)
  })

  it('Should go on to the commodity page carrying origin on the trail', async () => {
    const { journeyId, response } = await driveHandler(post, {
      payload: { ...FRANCE_PAYLOAD, regionOfOriginCodeRequirement: 'no' }
    })

    expect(response.redirect).toBe(
      withTrail(pagePath(journeyId, 'commodities'), ['origin'])
    )
  })
})

describe('POST /origin — error messages', () => {
  it.each([
    [
      'no country',
      { ...FRANCE_PAYLOAD, countryOfOrigin: '' },
      'countryRequired'
    ],
    [
      'a country outside the list',
      { ...FRANCE_PAYLOAD, countryOfOrigin: 'XX' },
      'countryFromList'
    ],
    [
      'a region code required but empty',
      { ...FRANCE_PAYLOAD, regionOfOriginCodeSuffix: '' },
      'regionCodeRequired'
    ],
    [
      'a region code over five characters',
      { ...FRANCE_PAYLOAD, regionOfOriginCodeSuffix: 'ABCDEF' },
      'regionCodeMaxLength'
    ],
    [
      'an internal reference over 58 characters',
      { ...FRANCE_PAYLOAD, internalReferenceNumber: 'A'.repeat(59) },
      'internalReferenceMaxLength'
    ]
  ])(
    'Should show %s as its error in the error summary and save nothing',
    async (_name, payload, key) => {
      const result = await driveHandler(post, { payload })

      expect(
        result.view.context.errorSummary.errorList.map(({ text }) => text)
      ).toContain(copy.errors[key])
      expect(result.after).toEqual({})
    }
  )
})

describe('GET /origin with a saved country no longer offered', () => {
  it('Should show a saved country that has left the list as no longer available', async () => {
    const result = await driveHandler(get, {
      seed: { countryOfOrigin: 'XX', regionOfOriginCodeRequirement: 'no' }
    })

    expect(Object.values(result.view.context.errors)).toContain(
      copy.errors.countryNoLongerAvailable
    )
  })
})

describe('GET /origin — where Back goes', () => {
  it('Should send Back to the dashboard for a notification with no answer and no trail', async () => {
    const result = await driveHandler(get)

    expectBackLinkIsPath(result, dashboardPath())
  })

  it('Should send Back to the dashboard when opened from the dashboard', async () => {
    const result = await driveHandler(get, {
      startingFrom: [{ query: trailQuery(TRAIL_START.dashboard) }]
    })

    expectBackLinkIsPath(result, dashboardPath())
  })

  it('Should send Back to the overview when opened from the overview', async () => {
    const result = await driveHandler(get, {
      seed: SAVED_ANSWERS,
      startingFrom: [{ query: trailQuery(TRAIL_START.overview) }]
    })

    expectBackLinkIsPath(result, hubPath(result.journeyId))
  })

  it('Should send Back to the overview for a notification with a committed answer and no trail', async () => {
    const result = await driveHandler(get, { seed: SAVED_ANSWERS })

    expectBackLinkIsPath(result, hubPath(result.journeyId))
  })

  it('Should send Back to the dashboard for a trail naming a place the journey does not have', async () => {
    const result = await driveHandler(get, {
      startingFrom: [{ query: trailQuery('not-a-place') }]
    })

    expectBackLinkIsPath(result, dashboardPath())
  })

  describe('with the INS frontend at a configured address', () => {
    const setInsFrontendBaseUrl = useInsFrontendBaseUrl()

    beforeEach(() => {
      setInsFrontendBaseUrl('http://ins.example/')
    })

    it('Should send Back to the INS type question for this notification, naming germinal products', async () => {
      const result = await driveHandler(get, {
        startingFrom: [{ query: trailQuery(TRAIL_START.ins) }]
      })

      expectBackLinkIsPath(
        result,
        `http://ins.example/notification-type?notification-id=${result.journeyId}&current-notification-type=${SET_ID}`
      )
    })
  })
})
