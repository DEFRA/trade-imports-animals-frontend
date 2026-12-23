import { readFileSync } from 'node:fs'
import Crumb from '@hapi/crumb'
import Hapi from '@hapi/hapi'
import { afterEach, beforeAll, beforeEach, expect, vi } from 'vitest'
import createFetchMock from 'vitest-fetch-mock'
import { config } from '../../../config/config.js'
import { restoreConfigAfterEach } from '../../common/test-helpers/restore-config-after-each.js'
import { SET_ID } from '../../../../test/fixtures/index.js'
import { catchAll } from '../../common/helpers/errors.js'
import { buildDispatch } from '../flow/dispatch.js'
import { currentSetId } from '../shared/set-context.js'
import { pagePath } from '../shared/paths.js'
import { HTTP_STATUS_INTERNAL_SERVER_ERROR } from '../lib/http-status.js'
import { records as recordsReal } from '../services/persistence/records/real/index.js'
import { records as recordsStub } from '../services/persistence/records/stub/index.js'
import { session as sessionStub } from '../services/persistence/session/stub.js'
import { BackendRequestError } from '../services/persistence/records/errors.js'
import { markErrorLogged } from '../../common/helpers/logging/logged-error.js'
import { namedValuesText } from '../../common/helpers/logging/named-values-text.js'
import { JOURNEY_ACTION_REFUSED_MESSAGE } from './journey.js'
import {
  ecsLine,
  cdpCheckedRecordingLogger
} from '../../common/test-helpers/ecs-log-lines.js'
import { BACKEND_DEPENDENCY } from '../../common/helpers/backend-client/backend-dependency.js'
import {
  CYA_SLUG,
  REFUSAL_LOG_MESSAGE,
  SAVE_FALLBACK_LOG_MESSAGE,
  UNOPENED_PAGE_LOG_MESSAGE
} from '../shared/kit.js'
import { purgeFulfilments, wipeSet } from '../bridge/purge.js'
import { assembleFulfilments } from '../bridge/assemble-fulfilments.js'
import { projectAnswers } from '../bridge/fulfilments/index.js'
import { store } from './store.js'
import { configureRecords, records } from './persistence/records.js'
import {
  configureSession,
  flowOnlyAnswersCookie,
  knownJourneysCookie
} from './persistence/session.js'
import { configureReadyForCheckYourAnswers } from './read.js'
import { organisationIdOf } from '../../common/helpers/organisation-id.js'
import { withRequestIds } from '../../common/helpers/request-context.js'

export const authenticatedCredentials = Object.freeze({
  contactId: 2100010101,
  name: 'Andrew Farmer',
  currentRelationshipId: '5900001',
  organisationId: '5900001'
})

export const authenticatedActor = Object.freeze({
  id: String(authenticatedCredentials.contactId),
  source: 'dynamics-contact',
  userType: 'B2C',
  displayName: authenticatedCredentials.name,
  organisationId: authenticatedCredentials.organisationId
})

const chainableResponse = (fields) => {
  const response = { ...fields }
  const headers = {}
  return Object.defineProperties(response, {
    headers: { value: headers },
    code: {
      value: (statusCode) => {
        response.statusCode = statusCode
        return response
      }
    },
    header: {
      value: (name, value) => {
        headers[name.toLowerCase()] = value
        return response
      }
    }
  })
}

const stubResponse = (payload) => chainableResponse({ payload })

const stubView = (captured) => (view, context) => {
  const rendered = chainableResponse({ view, context, statusCode: 200 })
  captured.view = rendered
  return rendered
}

export const registerTestRequestLogger = (server) => {
  server.decorate('request', 'logger', () => cdpCheckedRecordingLogger(), {
    apply: true
  })
}

/** Decorates every request with one shared recording logger and returns it, so
 * a test can read every line logged across several injects. */
export const registerSharedTestRequestLogger = (server) => {
  const logger = cdpCheckedRecordingLogger()
  server.decorate('request', 'logger', logger)
  return logger
}

export const registerTestSessionAuth = (server) => {
  server.auth.scheme('test-session', () => ({
    authenticate: (_request, h) =>
      h.authenticated({ credentials: authenticatedCredentials })
  }))
  server.auth.strategy('session', 'test-session')
}

export const crumbProtectedServerMounting = async (routes, prefix) => {
  const server = Hapi.server()
  await server.register(Crumb)
  registerTestSessionAuth(server)
  await server.register(
    {
      name: 'routes-under-test',
      register: (inner) => inner.route(routes)
    },
    { routes: { prefix } }
  )
  return server
}

const cookieRecorder = () => {
  const cookies = {}
  const calls = []
  const unstated = []
  return {
    cookies,
    calls,
    unstated,
    state: (name, value) => {
      calls.push([name, value])
      cookies[name] = value
    },
    unstate: (name) => {
      unstated.push(name)
      delete cookies[name]
    }
  }
}

/** A response toolkit that records what the handler rendered. Pass the request
 * to expose it as `h.request`. */
export const stubH = (request) => {
  const captured = {}
  return {
    ...cookieRecorder(),
    request,
    view: stubView(captured),
    redirect: (to) => chainableResponse({ redirect: to }),
    response: stubResponse,
    captured
  }
}

export const actWithSessionOrganisation = (request, fn) =>
  withRequestIds({ organisationId: organisationIdOf(request) }, fn)

export const journeyRequest = (
  journeyId,
  { knownJourneyIds, ...overrides } = {}
) => {
  return {
    app: {},
    payload: {},
    query: {},
    headers: {},
    logger: cdpCheckedRecordingLogger(),
    auth: {
      isAuthenticated: true,
      credentials: authenticatedCredentials
    },
    ...overrides,
    params: { journeyId, ...overrides.params },
    state: {
      [knownJourneysCookie()]:
        knownJourneyIds ?? (journeyId ? [journeyId] : []),
      ...overrides.state
    }
  }
}

export const recordingH = () => cookieRecorder()

export const backendJourneyId = 'GBN-AG-26-ABC123'

export const backendNotification = ({
  journeyId = backendJourneyId,
  status = 'DRAFT',
  fulfilments = [],
  concurrencyToken = 0,
  submittedAt = null
} = {}) =>
  JSON.stringify({
    referenceNumber: journeyId,
    fulfilments,
    status,
    created: '2026-07-23T09:00:00Z',
    submittedAt,
    concurrencyToken
  })

const requestLocation = (pathOf, journeyId, query) => {
  if (!pathOf) {
    return {}
  }
  const path = pathOf(journeyId)
  const url = new URL(path, 'http://localhost')
  Object.entries(query).forEach(([name, value]) =>
    url.searchParams.set(name, value)
  )
  return { path, url }
}

/** The recoverable records error for a backend that answered 503 to
 * `operation`, marked as already logged by the records adapter. */
export const loggedBackendRefusal = (operation) =>
  markErrorLogged(
    new BackendRequestError(
      { dependency: BACKEND_DEPENDENCY, operation },
      {
        status: 503,
        statusText: 'Service Unavailable'
      }
    )
  )

const recordsRejectingSaves = (failure) => ({
  ...recordsStub,
  replaceFulfilment: async () => {
    throw failure
  }
})

/** A starting state for `driveHandler`: the journey is submitted and an
 * amendment opened on it. */
export const amendmentOpened = () => ({
  seedStore: async (journeyId) => {
    await store.submit(journeyId)
    await records.amend(journeyId)
  }
})

/** A starting state for `driveHandler`: the journey holds `answers` in the
 * session only, never in the records store. */
export const withFlowOnlyAnswers = (answers) => ({
  cookies: (journeyId) => ({
    [flowOnlyAnswersCookie()]: { [journeyId]: answers }
  })
})

export const trailQuery = (...entries) => ({ from: entries.join(',') })

export const reviewChangeLinkQuery = () => trailQuery(CYA_SLUG)

export const trailRequestOf = (entries) =>
  journeyRequest('j-1', { query: trailQuery(...entries) })

/** A starting state for `driveHandler`: the records store refuses every save
 * the handler makes, with `failure`. */
export const refusingSaves = (failure) => ({
  handlerRecords: recordsRejectingSaves(failure)
})

/** Starting states for `driveHandler`: an amendment of a submitted notification, opened from a Change link. */
export const amendmentOpenedFromChangeLink = () => [
  amendmentOpened(),
  { query: reviewChangeLinkQuery() }
]

const refuseUnknownOptions = (unknownOptions) => {
  const unknown = Object.keys(unknownOptions)
  if (unknown.length > 0) {
    throw new Error(
      `driveHandler does not take ${unknown.join(', ')}: seed that state through a helper in startingFrom`
    )
  }
}

const seedStoreForStartingStates = async (journeyId, startingFrom) => {
  for (const { seedStore } of startingFrom) {
    await seedStore?.(journeyId)
  }
}

const cookiesOfStartingStates = (journeyId, startingFrom) =>
  Object.assign({}, ...startingFrom.map(({ cookies }) => cookies?.(journeyId)))

const queryOfStartingStates = (startingFrom) =>
  Object.assign({}, ...startingFrom.map(({ query }) => query))

const callHandlerWithStartingRecords = async (
  handler,
  request,
  h,
  startingFrom
) => {
  const refusingStates = startingFrom.filter(
    ({ handlerRecords }) => handlerRecords
  )
  if (refusingStates.length > 1) {
    throw new Error('driveHandler takes one refusingSaves starting state')
  }
  const refusingRecords = refusingStates[0]?.handlerRecords
  if (refusingRecords) {
    configureRecords(currentSetId(), refusingRecords)
  }
  try {
    return await handler(request, h)
  } finally {
    configureRecords(currentSetId(), recordsStub)
  }
}

/** Seeds a journey, runs one handler against it and reports the answers before
 * and after, alongside the cookies the handler set, the names of the cookies it
 * unstated and the lines it logged.
 * `startingFrom` lists the states the journey and request start in, each from
 * a helper: `amendmentOpened`, `withFlowOnlyAnswers`,
 * `reviewChangeLinkQuery` and `refusingSaves`. `journeyId` drives an existing
 * journey rather than creating one; `pathOf(journeyId)` gives the request the
 * path it was made to. `query` and `state` win over what a starting state
 * adds. It throws on any other option. */
export const driveHandler = async (handler, options = {}) => {
  const {
    payload = {},
    seed = {},
    params = {},
    query = {},
    state = {},
    journeyId,
    pathOf,
    startingFrom = [],
    ...unknownOptions
  } = options
  refuseUnknownOptions(unknownOptions)
  const journey = journeyId ? { journeyId } : await store.create()
  await store.seedAnswers(journey.journeyId, seed)
  await seedStoreForStartingStates(journey.journeyId, startingFrom)
  const requestQuery = { ...queryOfStartingStates(startingFrom), ...query }
  const request = journeyRequest(journey.journeyId, {
    payload,
    params,
    query: requestQuery,
    state: {
      ...cookiesOfStartingStates(journey.journeyId, startingFrom),
      ...state
    },
    ...requestLocation(pathOf, journey.journeyId, requestQuery)
  })
  const h = stubH(request)
  const response = await actWithSessionOrganisation(request, () =>
    callHandlerWithStartingRecords(handler, request, h, startingFrom)
  )
  const after = (await store.get(journey.journeyId)).answers
  return {
    journeyId: journey.journeyId,
    before: seed,
    after,
    response,
    view: h.captured.view,
    cookies: h.cookies,
    unstated: h.unstated,
    logger: request.logger
  }
}

const happyPathValues = JSON.parse(
  readFileSync(
    new URL(
      '../sets/live-animals/journeys/linear/flow/fixtures/happy-path.json',
      import.meta.url
    )
  )
).values

/** A complete notification, a fresh copy of the happy-path fixture. */
export const completeNotification = () => structuredClone(happyPathValues)

/** A complete notification whose main reason for import is `reasonForImport`:
 * `transit`, `transhipmentOrOnwardTravel` or `temporaryAdmissionHorses`. It
 * holds every follow-up answer that reason asks for. */
export const completeNotificationImportedFor = (reasonForImport) => {
  const followUpAnswersByReason = {
    transit: { portOfExit: 'GB DVR', destinationCountry: 'IE' },
    transhipmentOrOnwardTravel: { destinationCountry: 'IE' },
    temporaryAdmissionHorses: {
      exitDate: { day: '20', month: '12', year: '2026' },
      portOfExit: 'GB DVR'
    }
  }
  const answers = {
    ...completeNotification(),
    reasonForImport,
    ...followUpAnswersByReason[reasonForImport]
  }
  delete answers.purposeInInternalMarket
  return answers
}

/** The names of the live-animals obligations whose answers a copy keeps. */
export const obligationNamesKeptOnCopy = [
  'poApprovedReferenceNumber',
  'countryOfOrigin',
  'countryOfOriginSubdivisionCode',
  'commodityLines',
  'commodityCode',
  'speciesLatinName',
  'speciesCommonName',
  'reasonForImport',
  'purposeInInternalMarket',
  'animalsCertifiedFor',
  'meansOfTransport',
  'placeOfOrigin',
  'consignor',
  'consignee',
  'importer',
  'placeOfDestination'
]

export const itahcAnswers = () => ({
  documents: [
    {
      accompanyingDocumentType: 'ITAHC',
      accompanyingDocumentAttachmentType: 'PDF',
      accompanyingDocumentReference: 'GBHC1234567890',
      accompanyingDocumentDateOfIssue: { day: '12', month: '12', year: '2025' }
    }
  ]
})

/** A commodity line with commodityCode and speciesLatinName, plus any further fields. */
export const commodityLine = ({
  commodityCode = '0102',
  speciesLatinName = 'Bos taurus',
  ...fields
} = {}) => ({ commodityCode, speciesLatinName, ...fields })

/** A commodity line with every required field answered. */
export const completeCommodityLine = (overrides = {}) => ({
  ...completeNotification().commodityLines[0],
  ...overrides
})

/** Configures the records and session stubs, creates a journey and returns what
 * the purge tests drive it with: `seed` stores answers, `durable` reads them
 * back, `wipeOf` names the keys the evaluator purges and `buildRequest` makes a
 * request for the journey. */
export const purgeTestJourney = async () => {
  configureRecords(SET_ID, recordsStub)
  configureSession(SET_ID, sessionStub)
  await records.clear()
  configureReadyForCheckYourAnswers(SET_ID, () => false)
  const { journeyId } = await records.create()
  return {
    buildRequest: () => journeyRequest(journeyId),
    seed: (answers) =>
      records.replaceFulfilment(journeyId, assembleFulfilments(answers)),
    durable: async () =>
      projectAnswers((await records.load({ journeyId })).fulfilment),
    wipeOf: (answers) => {
      const fulfilments = assembleFulfilments(answers)
      return wipeSet(fulfilments, purgeFulfilments(fulfilments))
    }
  }
}

export const getHandlerOf = (featureModule) =>
  featureModule.routes.find((route) => route.method === 'GET').handler

export const expectBackLinkIsPath = (result, path) =>
  expect(result.view.context.backLink).toBe(path)

export const expectBackLinkIsPage = (result, slug) =>
  expectBackLinkIsPath(result, pagePath(result.journeyId, slug))

export const postHandlerOf = (featureModule) =>
  featureModule.routes.find((route) => route.method === 'POST').handler

export const postHandlerEndingWith = (featureModule, pathSuffix) =>
  featureModule.routes.find(
    (route) => route.method === 'POST' && route.path.endsWith(pathSuffix)
  ).handler

export const getHandlerEndingWith = (featureModule, pathSuffix) =>
  featureModule.routes.find(
    (route) => route.method === 'GET' && route.path.endsWith(pathSuffix)
  ).handler

export const fetchMock = createFetchMock(vi)

export const resetMocksAndConfigAfterTests = (...configKeys) => {
  restoreConfigAfterEach(['stubMode', ...configKeys])
  afterEach(() => {
    fetchMock.resetMocks()
    vi.unstubAllGlobals()
  })
}

export const useReferenceDataServing = () => {
  resetMocksAndConfigAfterTests()
  return (rows) => {
    config.set('stubMode', false)
    fetchMock.enableMocks()
    fetchMock.mockResponse(async () => ({ body: JSON.stringify(rows) }))
  }
}

/**
 * Asserts the logger holds exactly one line: the ECS line `ecsLine` builds for
 * `logged`, a `{ level, message, fields }` description.
 */
export const expectOneLogged = (logger, logged) =>
  expect(logger.entries).toEqual([ecsLine(logged)])

export const entriesWithMessageStarting = (logger, text) =>
  logger.entries.filter(({ message }) => message.startsWith(text))

export const expectNoRefusalLogged = (logger) =>
  expect(entriesWithMessageStarting(logger, REFUSAL_LOG_MESSAGE)).toEqual([])

export const journeyLineLogged = ({
  level,
  message,
  journeyId,
  reason,
  organisationId,
  error,
  statusCode,
  ...values
}) => {
  const tenantMessage = namedValuesText(values)
  const hasTenant = organisationId !== undefined || tenantMessage !== undefined
  return {
    level,
    message,
    fields: {
      event: { reference: journeyId, reason },
      ...(hasTenant
        ? { tenant: { id: organisationId, message: tenantMessage } }
        : {}),
      error,
      http:
        statusCode === undefined
          ? undefined
          : { response: { status_code: statusCode } }
    }
  }
}

export const journeyActionRefusedLogged = (refusal) =>
  journeyLineLogged({
    level: 'info',
    message: JOURNEY_ACTION_REFUSED_MESSAGE,
    ...refusal
  })

export const expectOneJourneyActionRefusedLogged = (logger, refusal) =>
  expectOneLogged(logger, journeyActionRefusedLogged(refusal))

/** The refusal as logged: the journey id and reason as its event, at info unless
 * `level` says otherwise, with the other details and the error codes in
 * `tenant.message`. */
export const refusalLogged = ({
  journeyId,
  reason,
  errorCodes = [],
  level = 'info',
  ...details
}) =>
  journeyLineLogged({
    level,
    message: REFUSAL_LOG_MESSAGE,
    journeyId,
    reason,
    ...details,
    errorCodes
  })

export const expectOneRefusalLogged = (logger, refusal) =>
  expectOneLogged(logger, refusalLogged(refusal))

/** The save fallback as logged: the journey id as its event, at info, with the
 * error and status code it is given, and the ids the page passed in
 * `tenant.message`. */
export const saveFallbackLogged = ({ journeyId, ...ids }) =>
  journeyLineLogged({
    level: 'info',
    message: SAVE_FALLBACK_LOG_MESSAGE,
    journeyId,
    ...ids
  })

export const expectOneSaveFallbackLogged = (logger, fallback) =>
  expectOneLogged(logger, saveFallbackLogged(fallback))

/** Save and continue landing on a page that asks for a missing earlier answer,
 * as logged: the journey id as its event, at info, with the saved page, the
 * page landed on and the missing answers in `tenant.message`. */
export const unopenedPageLogged = ({
  journeyId,
  savedPageId,
  unopenedPageId,
  missingAnswerIds
}) =>
  journeyLineLogged({
    level: 'info',
    message: UNOPENED_PAGE_LOG_MESSAGE,
    journeyId,
    savedPageId,
    unopenedPageId,
    missingAnswerIds
  })

/** Asserts a save fallback: the page re-rendered with its recoverable
 * banner at HTTP 500, having logged the fallback once, at info, with the ids
 * the page passed. */
export const expectRecoverableSaveFallback = (result, fallback) => {
  expect(result.response.statusCode).toBe(HTTP_STATUS_INTERNAL_SERVER_ERROR)
  expect(result.view.context.recoverableError).toBe(true)
  expectOneSaveFallbackLogged(result.logger, {
    journeyId: result.journeyId,
    ...fallback
  })
}

export const useStubbedJourney = (setId, dispatchPages) => {
  beforeAll(() => {
    configureSession(setId, sessionStub)
    buildDispatch(setId, dispatchPages)
  })
  beforeEach(async () => {
    configureRecords(setId, recordsStub)
    await store.clear()
  })
}

export const useBackendRecords = (setId) => {
  beforeAll(() => {
    configureRecords(setId, recordsReal)
    configureSession(setId, sessionStub)
  })
  beforeEach(() => {
    fetchMock.enableMocks()
    fetchMock.mockClear()
  })
  resetMocksAndConfigAfterTests()
}

export const expectRemovalRefusedLogged = ({ logger, journeyId }, details) =>
  expectOneRefusalLogged(logger, { journeyId, errorCodes: [], ...details })

export const errorViewContextFor = (response) => {
  const view = vi.fn()
  catchAll(
    { response, logger: { error: vi.fn() } },
    {
      view: view.mockReturnThis(),
      code: vi.fn().mockReturnThis(),
      continue: Symbol('continue')
    }
  )
  return view.mock.calls[0]?.[1]
}
