import { SET_ID } from '../../../../../test/fixtures/index.js'
import { vi } from 'vitest'

import {
  configureRecords,
  postedConcurrencyToken,
  records,
  STALE_CONCURRENCY_TOKEN
} from './records.js'
import { store } from '../store.js'
import { records as recordsStub } from '../../services/persistence/records/stub/index.js'
import { recordEmfDocuments } from '../../../common/test-helpers/emf-documents.js'

const JOURNEY_EVENTS = Object.freeze({
  started: 'journey.started',
  submitted: 'journey.submitted',
  amended: 'journey.amended',
  copied: 'journey.copied',
  deleted: 'journey.deleted',
  conflict: 'journey.concurrency.conflict'
})

const counted = (...names) =>
  names.map((name) => ({ name, value: 1, unit: 'Count', dimensions: {} }))

describe('records journey counters', () => {
  const emf = recordEmfDocuments()

  const journeyCounts = () =>
    Object.values(JOURNEY_EVENTS).flatMap((name) =>
      emf.publishesOf(name).map((publish) => ({ name, ...publish }))
    )

  beforeEach(async () => {
    configureRecords(SET_ID, recordsStub)
    await store.clear()
  })

  test('starting, submitting, amending, copying and deleting a journey each count one event with no dimensions', async () => {
    const started = await records.create()
    await records.submit(started.journeyId, undefined, started.concurrencyToken)
    const amended = await records.amend(started.journeyId)
    await records.copy(started.journeyId, amended.concurrencyToken)
    await records.softDelete(started.journeyId)

    await vi.waitFor(() =>
      expect(journeyCounts()).toEqual(
        counted(
          JOURNEY_EVENTS.started,
          JOURNEY_EVENTS.submitted,
          JOURNEY_EVENTS.amended,
          JOURNEY_EVENTS.copied,
          JOURNEY_EVENTS.deleted
        )
      )
    )
  })

  test('a start, submission, amendment, copy or deletion that resolves to no journey counts no event', async () => {
    const resolvesToNoJourney = async () => undefined
    const journeyId = 'unknown-journey'
    configureRecords(SET_ID, {
      ...recordsStub,
      create: resolvesToNoJourney,
      submit: resolvesToNoJourney,
      amend: resolvesToNoJourney,
      copy: resolvesToNoJourney,
      softDelete: resolvesToNoJourney
    })

    await records.create()
    await records.submit(journeyId, undefined, 0)
    await records.amend(journeyId)
    await records.copy(journeyId, 0)
    await records.softDelete(journeyId)
    await emf.publishMarkerAndAwaitEarlierPublishes()

    expect(journeyCounts()).toEqual([])
  })

  test('a save the store refuses for a stale concurrency token counts one conflict and rethrows the refusal', async () => {
    const started = await records.create()
    await records.replaceFulfilment(started.journeyId, {}, { known: started })

    await expect(
      records.replaceFulfilment(started.journeyId, {}, { known: started })
    ).rejects.toMatchObject({ code: STALE_CONCURRENCY_TOKEN })

    await vi.waitFor(() =>
      expect(journeyCounts()).toEqual(
        counted(JOURNEY_EVENTS.started, JOURNEY_EVENTS.conflict)
      )
    )
  })

  test('a submit the store refuses for a stale concurrency token counts one conflict and no submission, and rethrows the refusal', async () => {
    const started = await records.create()

    await expect(
      records.submit(started.journeyId, undefined, 99)
    ).rejects.toMatchObject({ code: STALE_CONCURRENCY_TOKEN })

    await vi.waitFor(() =>
      expect(journeyCounts()).toEqual(
        counted(JOURNEY_EVENTS.started, JOURNEY_EVENTS.conflict)
      )
    )
  })
})

describe('postedConcurrencyToken', () => {
  test.each(['', null, undefined])(
    'a posted token of %j reads as nothing',
    (concurrencyToken) => {
      expect(
        postedConcurrencyToken({ payload: { concurrencyToken } })
      ).toBeUndefined()
    }
  )

  test('a post with no payload reads as nothing', () => {
    expect(postedConcurrencyToken({})).toBeUndefined()
  })

  test('a posted token reads as its number', () => {
    expect(postedConcurrencyToken({ payload: { concurrencyToken: '3' } })).toBe(
      3
    )
  })
})
