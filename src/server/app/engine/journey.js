import Boom from '@hapi/boom'
import {
  journeyCookieNames,
  session,
  sessionConfiguredFor
} from './persistence/session.js'
import { currentSetBase, currentSetId } from '../shared/set-context.js'
import { records, SUBMITTED } from './persistence/records.js'
import { buildActor } from '../../common/helpers/actor-helpers.js'
import { carriedFulfilmentsFrom } from '../bridge/carried-answers.js'
import { errFieldUnlessLogged } from '../../common/helpers/logging/logged-error.js'
import { journeyLogArguments } from '../../common/helpers/logging/journey-log-arguments.js'
import {
  journeyEventFields,
  tenantFields
} from '../../common/helpers/logging/log-fields.js'

/**
 * Registers the active set's journey cookies on the server, scoped to the
 * set's mount. Call it inside the set's context, after `registerSetMount` and
 * `configureSession`.
 *
 * @param {object} server - the Hapi server the set is registering on.
 * @throws {Error} when the session is not configured for the active set.
 */
export const registerJourneyCookie = (server) => {
  const setId = currentSetId()
  if (!sessionConfiguredFor(setId)) {
    throw new Error(
      `Session not configured for set "${setId}" — call configureSession before registerJourneyCookie`
    )
  }

  const cookieOptions = Object.freeze({
    path: currentSetBase(),
    ttl: null,
    encoding: 'base64json',
    isSecure: false,
    isHttpOnly: true,
    isSameSite: 'Lax',
    clearInvalid: true,
    strictHeader: true
  })

  for (const name of journeyCookieNames()) {
    server.state(name, cookieOptions)
  }
}

const JOURNEY_REFUSAL = Object.freeze({
  NOT_FOUND: 'not-found',
  NOT_EDITABLE: 'not-editable'
})

const logJourneyActionRefused = (
  request,
  { action, journeyId, reason, ...details }
) => {
  request.logger.info(
    ...journeyLogArguments(
      { journeyId, reason, action, ...details },
      'Journey action refused'
    )
  )
}

const JOURNEY_MEMO = Symbol('currentJourney')

const memoRead = (request) => request?.app?.[JOURNEY_MEMO]

const memoWrite = (request, journey) => {
  if (request?.app) {
    request.app[JOURNEY_MEMO] = journey
  }
}

export const startJourney = async (request, h) => {
  const actor = buildActor(request.auth?.credentials)
  const journey = await records.create(actor)
  await session.addKnownJourney(request, h, journey.journeyId)
  memoWrite(request, journey)
  return journey
}

const loadAndRememberJourney = async (request, h, journeyId) => {
  const loaded = await records.load({ journeyId })
  if (loaded && !(await isKnownJourney(request, journeyId))) {
    request.logger.info(
      journeyEventFields({ journeyId }),
      'Notification added to the known journeys of this session'
    )
    await session.addKnownJourney(request, h, journeyId)
  }
  return loaded
}

export const currentJourney = async (request, h) => {
  const cached = memoRead(request)
  if (cached) {
    return structuredClone(cached)
  }
  const journeyId = request.params?.journeyId
  if (!journeyId) {
    throw Boom.notFound()
  }
  const loaded = await loadAndRememberJourney(request, h, journeyId)
  if (!loaded) {
    throw Boom.notFound()
  }
  memoWrite(request, loaded)
  return structuredClone(loaded)
}

export const replaceJourneyFulfilment = async (
  request,
  journeyId,
  fulfilment
) => {
  const cached = memoRead(request)
  const memoKnown = cached?.journeyId === journeyId ? cached : undefined
  const payloadToken = request?.payload?.concurrencyToken
  const known =
    memoKnown ??
    (payloadToken != null
      ? { journeyId, concurrencyToken: Number(payloadToken) }
      : undefined)
  const actor = buildActor(request.auth?.credentials)
  const saved = await records.replaceFulfilment(journeyId, fulfilment, {
    known,
    actor
  })
  const next = { ...saved, fulfilment: structuredClone(fulfilment) }
  memoWrite(request, next)
  return next
}

export const listKnownJourneys = async (
  request,
  { page, sort, referenceNumber } = {}
) => {
  const journeyIds = await session.knownJourneyIds(request)
  return records.list({ journeyIds, page, sort, referenceNumber })
}

export const isKnownJourney = async (request, journeyId) =>
  (await session.knownJourneyIds(request)).includes(journeyId)

export const amendableJourney = async (request, h, journeyId) => {
  const journey = await loadAndRememberJourney(request, h, journeyId)
  if (!journey) {
    logJourneyActionRefused(request, {
      action: 'Amend',
      journeyId,
      reason: JOURNEY_REFUSAL.NOT_FOUND
    })
    return undefined
  }
  if (journey.status !== SUBMITTED) {
    logJourneyActionRefused(request, {
      action: 'Amend',
      journeyId,
      reason: JOURNEY_REFUSAL.NOT_EDITABLE,
      status: journey.status
    })
    return undefined
  }
  return journey
}

export const amendJourney = async (request, _h, journey) => {
  const actor = buildActor(request.auth.credentials)
  const editable = await records.amend(journey.journeyId, actor)
  memoWrite(request, editable)
  return editable
}

export const cancelAmendJourney = async (request, _h, journeyId) => {
  if (!(await isKnownJourney(request, journeyId))) {
    return undefined
  }
  const actor = buildActor(request.auth.credentials)
  const restored = await records.cancelAmend(journeyId, actor)
  memoWrite(request, restored)
  return restored
}

const logCopyCarryFailed = (
  request,
  { sourceJourneyId, copyJourneyId, err }
) => {
  request.logger.warn(
    {
      ...journeyEventFields({ journeyId: sourceJourneyId }),
      ...tenantFields({ copyJourneyId }),
      ...errFieldUnlessLogged(err)
    },
    'Copying notification failed to carry its answers — removing the copy'
  )
}

const logCopyRemovalFailed = (
  request,
  { sourceJourneyId, copyJourneyId, err }
) => {
  request.logger.warn(
    {
      ...journeyEventFields({ journeyId: copyJourneyId }),
      ...tenantFields({ sourceJourneyId }),
      ...errFieldUnlessLogged(err)
    },
    'Removing a copy whose carried-answers write failed also failed'
  )
}

const removeCopyLeftByFailedCarry = async (
  request,
  actor,
  sourceJourneyId,
  copyJourneyId,
  carryError
) => {
  logCopyCarryFailed(request, {
    sourceJourneyId,
    copyJourneyId,
    err: carryError
  })
  try {
    await records.softDelete(copyJourneyId, actor)
  } catch (softDeleteError) {
    logCopyRemovalFailed(request, {
      sourceJourneyId,
      copyJourneyId,
      err: softDeleteError
    })
  }
}

export const copyJourney = async (request, h, journeyId, concurrencyToken) => {
  const source = await records.load({ journeyId })
  if (!source) {
    logJourneyActionRefused(request, {
      action: 'Copy',
      journeyId,
      reason: JOURNEY_REFUSAL.NOT_FOUND
    })
    return undefined
  }
  const actor = buildActor(request.auth.credentials)
  const copied = await records.copy(journeyId, concurrencyToken, actor)
  memoWrite(request, copied)
  let saved
  try {
    saved = await replaceJourneyFulfilment(
      request,
      copied.journeyId,
      carriedFulfilmentsFrom(copied.fulfilment)
    )
  } catch (error) {
    await removeCopyLeftByFailedCarry(
      request,
      actor,
      journeyId,
      copied.journeyId,
      error
    )
    memoWrite(request, source)
    throw error
  }
  await session.addKnownJourney(request, h, copied.journeyId)
  return saved
}

export const softDeleteJourney = async (request, _h, journeyId) => {
  if (!(await isKnownJourney(request, journeyId))) {
    return undefined
  }
  const actor = buildActor(request.auth.credentials)
  return records.softDelete(journeyId, actor)
}
