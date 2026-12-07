import { describe, it } from 'vitest'

import { hubPath, pagePath } from '../shared/paths.js'
import { TRAIL_START, withTrail } from '../shared/kit.js'
import { journeyReviewSlug } from '../flow/journey-flow.js'
import {
  amendmentOpened,
  driveHandler,
  expectBackLinkIsPath,
  reviewChangeLinkQuery,
  trailQuery
} from './test-support.js'

const backCases = ({ previousPage }) => [
  ...(previousPage
    ? [
        [
          'the page Save and continue was pressed on',
          () => [{ query: trailQuery(TRAIL_START.overview, previousPage) }],
          (journeyId) =>
            withTrail(pagePath(journeyId, previousPage), [TRAIL_START.overview])
        ]
      ]
    : []),
  [
    'Overview when opened from Overview',
    () => [{ query: trailQuery(TRAIL_START.overview) }],
    (journeyId) => hubPath(journeyId)
  ],
  [
    'the review when opened from a Change link',
    () => [{ query: reviewChangeLinkQuery() }],
    (journeyId) => pagePath(journeyId, journeyReviewSlug())
  ],
  [
    'the review when opened from a Change link while amending',
    () => [amendmentOpened(), { query: reviewChangeLinkQuery() }],
    (journeyId) => pagePath(journeyId, journeyReviewSlug())
  ],
  [
    'Overview when the trail names a place the journey does not have',
    () => [{ query: trailQuery('not-a-place') }],
    (journeyId) => hubPath(journeyId)
  ],
  [
    'Overview when nothing says where the trader came from',
    () => [],
    (journeyId) => hubPath(journeyId)
  ]
]

/**
 * Registers the Back cases of a page rendered by `get`: one test for each
 * place the trader can have come from.
 */
export const itSendsBackToWhereTheTraderCameFrom = (
  get,
  { seed = {}, previousPage } = {}
) =>
  describe('Back', () => {
    it.each(backCases({ previousPage }))(
      'Should go to %s',
      async (_entryPoint, startingStates, backLinkFor) => {
        const result = await driveHandler(get, {
          seed,
          startingFrom: startingStates()
        })

        expectBackLinkIsPath(result, backLinkFor(result.journeyId))
      }
    )
  })

/**
 * Registers the Back case of a refused save: the page shown again goes Back
 * to the page Save and continue was pressed on.
 */
export const itSendsBackToWhereTheTraderCameFromOnRefusal = (
  post,
  { seed = {}, payload, savedPage }
) =>
  it(`Should go back to ${savedPage}, the page Save and continue was pressed on, from the page shown again after a refused save`, async () => {
    const result = await driveHandler(post, {
      seed,
      payload,
      startingFrom: [{ query: trailQuery(TRAIL_START.overview, savedPage) }]
    })

    expectBackLinkIsPath(
      result,
      withTrail(pagePath(result.journeyId, savedPage), [TRAIL_START.overview])
    )
  })
