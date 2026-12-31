import { SET_ID } from '../sets/live-animals/set.js'
import { beforeAll, describe, expect, it } from 'vitest'

import {
  createPath,
  dashboardPath,
  hubPath,
  pagePath
} from '../shared/paths.js'
import {
  driveHandler,
  expectOneLogged,
  journeyLineLogged,
  journeyRequest,
  stubH,
  useStubbedJourney
} from '../engine/test-support.js'
import { recordEmfDocuments } from '../../common/test-helpers/emf-documents.js'
import { dispatchPages } from '../sets/live-animals/journeys/linear/features/index.js'
import {
  entryGuardTarget,
  guardedJourneyPath,
  insTypeQuestionUrl,
  leaveJourneyLink
} from './entry-guard.js'
import { configureJourneyFlow } from './journey-flow.js'
import { registerSetMount, withSetContext } from '../shared/set-context.js'

const ORIGIN_SLUG = 'origin'
const JOURNEY = { journeyId: 'j-1' }
const ANSWERED = { countryOfOrigin: 'FR' }
const ENTRY_REDIRECT = 'journey.entry.redirect'

describe('entry guard', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  const guardFor = (options) =>
    driveHandler(entryGuardTarget, { pathOf: hubPath, ...options })

  it('Should exempt the dashboard, the entry page and its children, and start', () => {
    expect(guardedJourneyPath(dashboardPath())).toBe(false)
    expect(guardedJourneyPath('/')).toBe(false)
    expect(guardedJourneyPath(pagePath('j-1', ORIGIN_SLUG))).toBe(false)
    expect(guardedJourneyPath(pagePath('j-1', 'origin/anything'))).toBe(false)
    expect(guardedJourneyPath(createPath())).toBe(false)
    expect(guardedJourneyPath('/some-other-prototype/origin')).toBe(false)
  })

  it.each(['amend', 'cancel-amend', 'copy', 'delete'])(
    'Should exempt the %s action',
    (action) => {
      expect(guardedJourneyPath(pagePath('j-1', action))).toBe(false)
    }
  )

  it.each([
    ['Overview', (journeyId) => hubPath(journeyId)],
    [
      'the review page',
      (journeyId) => pagePath(journeyId, 'notification-view')
    ],
    ['the declaration', (journeyId) => pagePath(journeyId, 'declaration')],
    [
      'the confirmation page',
      (journeyId) => pagePath(journeyId, 'confirmation')
    ]
  ])(
    'Should send %s of a notification with no entered answer to the entry page',
    async (_name, pathFor) => {
      const { journeyId, response } = await guardFor({
        pathOf: pathFor
      })
      expect(response).toBe(pagePath(journeyId, ORIGIN_SLUG))
    }
  )

  it('Should log the redirect once with the journey id as event.reference and the set named in the message', async () => {
    const { journeyId, logger } = await guardFor()

    expectOneLogged(
      logger,
      journeyLineLogged({
        level: 'info',
        message: 'No answer entered, sent to the first page',
        setId: SET_ID,
        journeyId
      })
    )
  })

  it('Should let a notification with an entered answer straight through', async () => {
    const { response } = await guardFor({ seed: ANSWERED })
    expect(response).toBeNull()
  })

  describe(ENTRY_REDIRECT, () => {
    const emf = recordEmfDocuments()

    it('Should count exactly one redirect for a notification with no entered answer', async () => {
      await guardFor()

      await emf.publishMarkerAndAwaitEarlierPublishes()
      expect(emf.valuesOf(ENTRY_REDIRECT)).toEqual([1])
    })

    it('Should count no redirect for a notification with an entered answer', async () => {
      await guardFor({ seed: ANSWERED })

      await emf.publishMarkerAndAwaitEarlierPublishes()
      expect(emf.valuesOf(ENTRY_REDIRECT)).toEqual([])
    })
  })

  it('Should treat a notification whose only answer is a flow-only key as having none', async () => {
    const { journeyId, response } = await guardFor({
      seed: { declaration: 'confirmed' }
    })
    expect(response).toBe(pagePath(journeyId, ORIGIN_SLUG))
  })

  it('Should reject with not found for a guarded path of a notification that does not exist', async () => {
    const request = journeyRequest('GBN-0000-0000-0000', {
      path: pagePath('GBN-0000-0000-0000', 'notification-view')
    })

    await expect(
      entryGuardTarget(request, stubH(request))
    ).rejects.toMatchObject({ isBoom: true, output: { statusCode: 404 } })
  })

  it('Should never consult the notification for an exempt path', async () => {
    const request = journeyRequest(undefined, { path: createPath() })
    expect(await entryGuardTarget(request, stubH(request))).toBeNull()
  })
})

describe('#leaveJourneyLink — Overview, else the dashboard until an answer is entered', () => {
  it('Should be the dashboard for a notification with no entered answer', () => {
    expect(leaveJourneyLink(JOURNEY, {})).toBe(dashboardPath())
  })

  it('Should be Overview once an answer is entered', () => {
    expect(leaveJourneyLink(JOURNEY, ANSWERED)).toBe(hubPath('j-1'))
  })
})

describe('entry guard in another set', () => {
  const OTHER_SET_ID = 'other-set'
  const OTHER_SET_BASE = '/other-set'
  const OTHER_ENTRY_SLUG = 'start-here'

  beforeAll(() => {
    registerSetMount(OTHER_SET_ID, OTHER_SET_BASE)
    configureJourneyFlow(OTHER_SET_ID, {
      sections: [],
      taskRows: [],
      entryPage: { slug: OTHER_ENTRY_SLUG },
      actionSlugs: {}
    })
  })

  const inOtherSet = (fn) => withSetContext(OTHER_SET_ID, fn)

  it('Should exempt that set own entry page and guard the other set entry page', () => {
    inOtherSet(() => {
      expect(
        guardedJourneyPath(`${OTHER_SET_BASE}/notifications/j-1/start-here`)
      ).toBe(false)
      expect(
        guardedJourneyPath(`${OTHER_SET_BASE}/notifications/j-1/origin`)
      ).toBe(true)
    })
  })

  it('Should leave a notification to that set list when it has no answer', () => {
    inOtherSet(() => {
      expect(leaveJourneyLink(JOURNEY, {})).toBe(OTHER_SET_BASE)
    })
  })

  it('Should name that set in the type question address', () => {
    const address = inOtherSet(() => insTypeQuestionUrl('j-1'))

    expect(new URL(address).searchParams.get('current-notification-type')).toBe(
      OTHER_SET_ID
    )
  })
})
