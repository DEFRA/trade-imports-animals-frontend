import { beforeEach, describe, expect, it } from 'vitest'
import { records } from './stub/index.js'
import {
  AMEND,
  DELETED,
  DRAFT,
  SUBMITTED
} from '../../../engine/persistence/records.js'
import { obligationSet } from '../../../model/obligations/manifest.js'
import { assembleFulfilments } from '../../../bridge/assemble-fulfilments.js'
import { itahcAnswers } from '../../../engine/test-support.js'

const { countryOfOrigin } = obligationSet()

const originFulfilment = (value) => ({ [countryOfOrigin.id]: value })

const UNKNOWN_JOURNEY_ID = 'GBN-AG-26-000000'

const submitAtLoadedToken = async (journeyId) => {
  const { concurrencyToken } = await records.load({ journeyId })
  return records.submit(journeyId, undefined, concurrencyToken)
}

const copyAtLoadedToken = async (journeyId) => {
  const { concurrencyToken } = await records.load({ journeyId })
  return records.copy(journeyId, concurrencyToken)
}

describe('records durable port — create and load', () => {
  beforeEach(() => records.clear())

  it('Should mint a GBN-AG-YY-XXXXXX reference as the journeyId', async () => {
    const { journeyId } = await records.create()
    const year = String(new Date().getFullYear() % 100).padStart(2, '0')
    expect(journeyId).toMatch(
      new RegExp(`^GBN-AG-${year}-[0-9A-HJKMNP-TV-Z]{6}$`)
    )
  })

  it('Should mint a distinct reference per journey', async () => {
    const first = await records.create()
    const second = await records.create()
    expect(second.journeyId).not.toBe(first.journeyId)
  })

  it('Should resolve load by journeyId', async () => {
    const { journeyId } = await records.create()
    expect((await records.load({ journeyId })).journeyId).toBe(journeyId)
  })

  it('Should mint an empty decoded canonical fulfilment, never answers', async () => {
    const journey = await records.create()

    expect(journey.fulfilment).toEqual({})
    expect(journey).not.toHaveProperty('answers')
  })
})

describe('records durable port — replace fulfilment and submit', () => {
  beforeEach(() => records.clear())

  it('Should whole-replace canonical fulfilment durably, with no submit', async () => {
    const { journeyId } = await records.create()
    await records.replaceFulfilment(journeyId, originFulfilment('FR'))
    expect((await records.load({ journeyId })).fulfilment).toEqual(
      originFulfilment('FR')
    )
    expect((await records.load({ journeyId })).status).toBe(DRAFT)
  })

  it('Should replace the whole canonical snapshot, not patch it', async () => {
    const { journeyId } = await records.create()
    await records.replaceFulfilment(journeyId, {
      ...originFulfilment('FR'),
      historic: 'first'
    })

    await records.replaceFulfilment(journeyId, originFulfilment('DE'))

    expect((await records.load({ journeyId })).fulfilment).toEqual(
      originFulfilment('DE')
    )
  })

  it('Should freeze after submit so a later replacement throws', async () => {
    const { journeyId } = await records.create()
    await records.replaceFulfilment(journeyId, originFulfilment('FR'))
    await submitAtLoadedToken(journeyId)
    await expect(
      records.replaceFulfilment(journeyId, { late: true })
    ).rejects.toThrow(/is submitted — writes blocked/)
  })

  it('Should stamp createdAt on create and keep it through the lifecycle', async () => {
    const created = await records.create()
    expect(created.createdAt).toEqual(expect.any(String))
    const submitted = await submitAtLoadedToken(created.journeyId)
    expect(submitted.createdAt).toBe(created.createdAt)
  })
})

describe('records durable port — amend and cancel amend', () => {
  beforeEach(() => records.clear())

  it('Should unfreeze on amend — status set to amend, submittedAt cleared, writes permitted', async () => {
    const { journeyId } = await records.create()
    await submitAtLoadedToken(journeyId)

    const amended = await records.amend(journeyId)

    expect(amended.status).toBe(AMEND)
    expect(amended.submittedAt).toBeNull()
    await records.replaceFulfilment(journeyId, originFulfilment('DE'))
    expect((await records.load({ journeyId })).fulfilment).toEqual(
      originFulfilment('DE')
    )
  })

  it('Should resubmit after an amend — the amend-and-resubmit cycle round-trips', async () => {
    const { journeyId } = await records.create()
    await submitAtLoadedToken(journeyId)
    await records.amend(journeyId)

    const resubmitted = await submitAtLoadedToken(journeyId)

    expect(resubmitted.status).toBe(SUBMITTED)
    expect(resubmitted.submittedAt).toEqual(expect.any(String))
  })

  it('Should cancel an amendment by restoring the submitted snapshot and freezing it again', async () => {
    const { journeyId } = await records.create()
    await records.replaceFulfilment(journeyId, originFulfilment('FR'))
    const submitted = await submitAtLoadedToken(journeyId)
    await records.amend(journeyId)
    await records.replaceFulfilment(journeyId, originFulfilment('DE'))

    const restored = await records.cancelAmend(journeyId)

    expect(restored).toMatchObject({
      status: SUBMITTED,
      submittedAt: submitted.submittedAt,
      fulfilment: originFulfilment('FR')
    })
    await expect(
      records.replaceFulfilment(journeyId, originFulfilment('NL'))
    ).rejects.toThrow(/is submitted — writes blocked/)
  })

  it('Should reject cancel amendment without an active submitted snapshot', async () => {
    const { journeyId } = await records.create()
    await expect(records.cancelAmend(journeyId)).rejects.toThrow(
      /has no amendment snapshot — cannot cancel amendment/
    )
  })

  it('Should reject amend on a journey that is not submitted', async () => {
    const { journeyId } = await records.create()
    await expect(records.amend(journeyId)).rejects.toThrow(
      /is not submitted — cannot amend/
    )
  })

  it('Should reject amend on an unknown journey', async () => {
    await expect(records.amend(UNKNOWN_JOURNEY_ID)).rejects.toThrow(
      /Unknown journey/
    )
  })
})

describe('records durable port — list', () => {
  beforeEach(() => records.clear())

  it('Should keep listing session-scoped by requested journey ids', async () => {
    const first = await records.create()
    const second = await records.create()
    await records.create()

    const listed = await records.list({
      journeyIds: [second.journeyId, UNKNOWN_JOURNEY_ID, first.journeyId]
    })

    expect(listed.rows.map((journey) => journey.journeyId)).toEqual([
      second.journeyId,
      first.journeyId
    ])
    expect(listed).toMatchObject({
      page: 1,
      size: 20,
      totalElements: 2,
      totalPages: 1
    })
  })

  it('Should list only an exact requested reference', async () => {
    const first = await records.create()
    const second = await records.create()

    const matched = await records.list({
      journeyIds: [first.journeyId, second.journeyId],
      referenceNumber: second.journeyId
    })
    const missing = await records.list({
      journeyIds: [first.journeyId, second.journeyId],
      referenceNumber: 'GBN-AG-26-ZZZZZZ'
    })

    expect(matched.rows.map((journey) => journey.journeyId)).toEqual([
      second.journeyId
    ])
    expect(matched.totalElements).toBe(1)
    expect(missing.rows).toEqual([])
    expect(missing.totalElements).toBe(0)
  })

  it('Should list nothing for an empty id set', async () => {
    await records.create()
    expect(await records.list({ journeyIds: [] })).toEqual({
      rows: [],
      page: 1,
      size: 20,
      totalElements: 0,
      totalPages: 0
    })
    expect(await records.list()).toEqual({
      rows: [],
      page: 1,
      size: 20,
      totalElements: 0,
      totalPages: 0
    })
  })
})

describe('records durable port — copy', () => {
  beforeEach(() => records.clear())

  it('Should copy source content into one new draft per concurrencyToken', async () => {
    const source = await records.create()
    await records.replaceFulfilment(source.journeyId, originFulfilment('FR'))

    const first = await copyAtLoadedToken(source.journeyId)
    const retry = await copyAtLoadedToken(source.journeyId)
    await records.replaceFulfilment(source.journeyId, originFulfilment('DE'))
    const deliberateSecond = await copyAtLoadedToken(source.journeyId)

    expect(first).toMatchObject({
      status: DRAFT,
      fulfilment: originFulfilment('FR')
    })
    expect(first.journeyId).not.toBe(source.journeyId)
    expect(retry.journeyId).toBe(first.journeyId)
    expect(deliberateSecond.journeyId).not.toBe(first.journeyId)
  })

  it('Should copy the submitted version while an amendment is open, not the edits in progress', async () => {
    const { journeyId } = await records.create()
    await records.replaceFulfilment(journeyId, originFulfilment('FR'))
    await submitAtLoadedToken(journeyId)
    await records.amend(journeyId)
    await records.replaceFulfilment(journeyId, originFulfilment('DE'))

    const copied = await copyAtLoadedToken(journeyId)

    expect(copied.fulfilment).toEqual(originFulfilment('FR'))
  })

  it('Should scope the copy dedupe by concurrencyToken to the source reference', async () => {
    const sourceA = await records.create()
    const sourceB = await records.create()

    const copyA = await copyAtLoadedToken(sourceA.journeyId)
    const copyB = await copyAtLoadedToken(sourceB.journeyId)

    expect(copyB.journeyId).not.toBe(copyA.journeyId)
    await expect(
      records.copy(UNKNOWN_JOURNEY_ID, 'unknown-source-key')
    ).rejects.toThrow(/Unknown journey/)
  })

  it('Should refuse a copy whose posted token the source has moved past, leaving the source as it was', async () => {
    const source = await records.create()
    const staleToken = source.concurrencyToken
    await records.replaceFulfilment(source.journeyId, originFulfilment('FR'))

    await expect(
      records.copy(source.journeyId, staleToken)
    ).rejects.toMatchObject({ status: 409, code: 'STALE_CONCURRENCY_TOKEN' })
    await expect(
      records.copy(source.journeyId, staleToken)
    ).rejects.toMatchObject({ status: 409, code: 'STALE_CONCURRENCY_TOKEN' })
    expect(await records.load({ journeyId: source.journeyId })).toMatchObject({
      status: DRAFT,
      fulfilment: originFulfilment('FR')
    })

    const copied = await copyAtLoadedToken(source.journeyId)
    const retried = await copyAtLoadedToken(source.journeyId)

    expect(retried.journeyId).toBe(copied.journeyId)
  })
})

describe('records durable port — soft delete', () => {
  beforeEach(() => records.clear())

  it('Should soft-delete idempotently and exclude the journey from lists', async () => {
    const journey = await records.create()

    const deleted = await records.softDelete(journey.journeyId)
    const retry = await records.softDelete(journey.journeyId)

    expect(deleted.status).toBe(DELETED)
    expect(retry.status).toBe(DELETED)
    expect(
      (await records.list({ journeyIds: [journey.journeyId] })).rows
    ).toEqual([])
  })
})

describe('records concurrency token', () => {
  beforeEach(() => records.clear())

  it('Should move the concurrency token on every save, as the backend does', async () => {
    const created = await records.create()
    const replaced = await records.replaceFulfilment(
      created.journeyId,
      originFulfilment('FR')
    )
    const submitted = await records.submit(
      created.journeyId,
      undefined,
      replaced.concurrencyToken
    )
    const amended = await records.amend(created.journeyId)
    const cancelled = await records.cancelAmend(created.journeyId)
    const deleted = await records.softDelete(created.journeyId)

    expect(replaced.concurrencyToken).toBe(created.concurrencyToken + 1)
    expect(submitted.concurrencyToken).toBe(replaced.concurrencyToken + 1)
    expect(amended.concurrencyToken).toBe(submitted.concurrencyToken + 1)
    expect(cancelled.concurrencyToken).toBe(amended.concurrencyToken + 1)
    expect(deleted.concurrencyToken).toBe(cancelled.concurrencyToken + 1)
  })

  it('Should refuse to submit at a token the journey has moved on from, leaving it a draft', async () => {
    const { journeyId, concurrencyToken: reviewed } = await records.create()
    await records.replaceFulfilment(journeyId, originFulfilment('FR'))

    await expect(
      records.submit(journeyId, undefined, reviewed)
    ).rejects.toMatchObject({ status: 409, code: 'STALE_CONCURRENCY_TOKEN' })
    expect((await records.load({ journeyId })).status).toBe(DRAFT)
  })

  it.each([undefined, null])(
    'Should refuse to submit without a token (%s) as the backend does, leaving it a draft',
    async (concurrencyToken) => {
      const { journeyId } = await records.create()

      await expect(
        records.submit(journeyId, undefined, concurrencyToken)
      ).rejects.toMatchObject({
        status: 400,
        errors: { concurrencyToken: 'concurrencyToken is required' }
      })
      expect((await records.load({ journeyId })).status).toBe(DRAFT)
    }
  )

  it('Should refuse to save at a token the journey has moved on from, leaving the fulfilment unchanged', async () => {
    const { journeyId, concurrencyToken: stale } = await records.create()
    await records.replaceFulfilment(journeyId, originFulfilment('FR'))

    await expect(
      records.replaceFulfilment(journeyId, originFulfilment('DE'), {
        known: { journeyId, concurrencyToken: stale }
      })
    ).rejects.toMatchObject({ status: 409, code: 'STALE_CONCURRENCY_TOKEN' })
    expect((await records.load({ journeyId })).fulfilment).toEqual(
      originFulfilment('FR')
    )
  })

  it('Should save at the current known token', async () => {
    const { journeyId } = await records.create()
    const { concurrencyToken } = await records.replaceFulfilment(
      journeyId,
      originFulfilment('FR')
    )

    const saved = await records.replaceFulfilment(
      journeyId,
      originFulfilment('DE'),
      { known: { journeyId, concurrencyToken } }
    )

    expect(saved.fulfilment).toEqual(originFulfilment('DE'))
  })
})

describe('records answersDifferFromSubmitted', () => {
  beforeEach(() => records.clear())

  const submittedWithOrigin = async (value) => {
    const { journeyId } = await records.create()
    await records.replaceFulfilment(journeyId, originFulfilment(value))
    await submitAtLoadedToken(journeyId)
    return journeyId
  }
  const differs = async (journeyId) =>
    (await records.load({ journeyId })).answersDifferFromSubmitted

  it('Should be false when an amendment starts', async () => {
    const journeyId = await submittedWithOrigin('FR')

    const amended = await records.amend(journeyId)

    expect(amended.answersDifferFromSubmitted).toBe(false)
  })

  it('Should be true once a notification answer differs and false once it is put back', async () => {
    const journeyId = await submittedWithOrigin('FR')
    await records.amend(journeyId)

    await records.replaceFulfilment(journeyId, originFulfilment('DE'))
    expect(await differs(journeyId)).toBe(true)

    await records.replaceFulfilment(journeyId, originFulfilment('FR'))
    expect(await differs(journeyId)).toBe(false)
  })

  it('Should stay false when only the uploaded documents change', async () => {
    const journeyId = await submittedWithOrigin('FR')
    await records.amend(journeyId)

    await records.replaceFulfilment(
      journeyId,
      assembleFulfilments({
        countryOfOrigin: 'FR',
        ...itahcAnswers()
      })
    )

    expect(await differs(journeyId)).toBe(false)
  })

  it('Should be false after resubmitting a changed amendment and when the next amendment starts', async () => {
    const journeyId = await submittedWithOrigin('FR')
    await records.amend(journeyId)
    await records.replaceFulfilment(journeyId, originFulfilment('DE'))
    expect(await differs(journeyId)).toBe(true)

    await submitAtLoadedToken(journeyId)
    expect(await differs(journeyId)).toBe(false)

    const amendedAgain = await records.amend(journeyId)
    expect(amendedAgain.answersDifferFromSubmitted).toBe(false)
  })

  it('Should be false after a changed amendment is cancelled', async () => {
    const journeyId = await submittedWithOrigin('FR')
    await records.amend(journeyId)
    await records.replaceFulfilment(journeyId, originFulfilment('DE'))
    expect(await differs(journeyId)).toBe(true)

    const cancelled = await records.cancelAmend(journeyId)

    expect(cancelled.answersDifferFromSubmitted).toBe(false)
    expect(await differs(journeyId)).toBe(false)
  })

  it('Should be false on a draft and on a submitted notification', async () => {
    const { journeyId } = await records.create()
    await records.replaceFulfilment(journeyId, originFulfilment('FR'))
    expect(await differs(journeyId)).toBe(false)

    await submitAtLoadedToken(journeyId)
    expect(await differs(journeyId)).toBe(false)
  })
})

describe('records durable port — submitted status', () => {
  beforeEach(() => records.clear())

  it('Should record Submitted, and again when resubmitted after an amendment', async () => {
    const { journeyId } = await records.create()
    const submitted = await submitAtLoadedToken(journeyId)
    await records.amend(journeyId)

    const resubmitted = await submitAtLoadedToken(journeyId)

    expect(submitted.status).toBe(SUBMITTED)
    expect(resubmitted.status).toBe(SUBMITTED)
  })

  it('Should restore Submitted when cancelling an amendment of a submitted notification', async () => {
    const { journeyId } = await records.create()
    await submitAtLoadedToken(journeyId)
    await records.amend(journeyId)

    const restored = await records.cancelAmend(journeyId)

    expect(restored.status).toBe(SUBMITTED)
  })
})
