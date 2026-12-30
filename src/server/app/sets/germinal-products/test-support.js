import { afterAll, beforeAll, beforeEach, expect, vi } from 'vitest'

import { configureFulfilmentRegistry } from '../../bridge/fulfilment-registry.js'
import { configureReadyForCheckYourAnswers } from '../../bridge/readiness-config.js'
import {
  expectOneLogged,
  journeyLineLogged
} from '../../engine/test-support.js'
import { entryGuardTarget, insTypeQuestionUrl } from '../../flow/entry-guard.js'
import { configureJourneyFlow } from '../../flow/journey-flow.js'
import {
  readyForCheckYourAnswers,
  rowStatus
} from '../../flow/section-status.js'
import { configureObligationSet } from '../../model/obligations/manifest.js'
import { configureCommodityReference } from '../../services/persistence/records/notification-mapper/commodity-reference.js'
import { dashboardPath } from '../../shared/paths.js'
import { enterSetContext, registerSetMount } from '../../shared/set-context.js'
import { commercialAddress } from '../../services/transporters/test-support.js'
import { featureEvaluationBindings } from './journeys/linear/features/evaluation.js'
import { originPage } from './journeys/linear/features/origin/page.js'
import { notificationActionSlugs } from './journeys/linear/features/notification-actions/notification-action-slugs.js'
import { REVIEW_SLUG } from './journeys/linear/features/check-answers/page.js'
import { LAYOUT } from './journeys/linear/config.js'
import { FLOW_ONLY_KEYS, sections } from './journeys/linear/flow/flow.js'
import { sectionCaptionOf } from './journeys/linear/flow/section-captions/index.js'
import { stripLabel } from './journeys/linear/flow/strip-label/index.js'
import { taskRows } from './journeys/linear/flow/task-rows.js'
import * as germinalProductsObligationSet from './obligations/index.js'
import * as commodities from './services/commodities/index.js'
import { SET_BASE, SET_ID } from './set.js'

export const useGerminalProductsSet = () => {
  beforeAll(() => {
    registerSetMount(SET_ID, SET_BASE)
    configureObligationSet(SET_ID, germinalProductsObligationSet)
    configureCommodityReference(SET_ID, commodities)
    configureFulfilmentRegistry(SET_ID, featureEvaluationBindings)
    configureReadyForCheckYourAnswers(SET_ID, readyForCheckYourAnswers)
    configureJourneyFlow(SET_ID, {
      sections,
      taskRows,
      rowStatus,
      insTypeQuestionUrl,
      flowOnlyKeys: FLOW_ONLY_KEYS,
      entryGuardTarget,
      entryPage: originPage,
      actionSlugs: notificationActionSlugs,
      reviewSlug: REVIEW_SLUG,
      layout: LAYOUT,
      stripLabel,
      sectionCaption: sectionCaptionOf
    })
  })
  beforeEach(() => {
    enterSetContext(SET_ID)
  })
}

export const germinalOriginSaved = {
  countryOfOrigin: 'FR',
  regionOfOriginCodeRequirement: 'no'
}

export const withGerminalOriginSaved = (seed) => ({
  ...germinalOriginSaved,
  ...seed
})

const partyAnswer = (name) => ({ name, address: { countryCode: 'FR' } })

export const germinalPartiesSaved = {
  placeOfOrigin: partyAnswer('Origin Farm'),
  consignor: partyAnswer('Sender Ltd'),
  consignee: partyAnswer('Buyer Ltd'),
  importer: partyAnswer('Importer Ltd'),
  placeOfDestination: partyAnswer('Destination Yard')
}

export const germinalBovineLine = {
  commodityCode: '05111000',
  speciesLatinName: 'Bos taurus',
  speciesCommonName: 'Domestic Cattle'
}

/**
 * The answers a page after the commodity questions needs before it opens:
 * the origin and one germinal commodity line.
 */
export const germinalEarlierAnswers = () =>
  withGerminalOriginSaved({ commodityLines: [germinalBovineLine] })

export const FIXTURE_TODAY = new Date('2026-12-01T09:00:00Z')

/**
 * Sets the clock's date to `FIXTURE_TODAY` for every test in the calling
 * scope, and puts the real clock back after them.
 */
export const useFixtureToday = () => {
  beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(FIXTURE_TODAY)
  })
  afterAll(() => vi.useRealTimers())
}

const germinalTransportSaved = {
  portOfEntry: 'GB ABD',
  arrivalDateAtPort: { day: '12', month: '12', year: '2026' },
  meansOfTransport: 'AIRPLANE',
  transportIdentification: 'FR-892-LK',
  transportDocumentReference: 'CMR-2026-884721',
  transporterType: 'Commercial',
  commercialTransporter: {
    id: 'garcia-livestock-transport',
    name: 'García Livestock Transport SL',
    address: commercialAddress,
    approvalNumber: 'ES-T2-45001294'
  }
}

export const completeGerminalNotification = (commodityLines) => ({
  ...germinalOriginSaved,
  ...germinalPartiesSaved,
  ...germinalTransportSaved,
  animalsCertifiedFor: 'germinal-products',
  reasonForImport: 'internalMarket',
  purposeInInternalMarket: 'breeding',
  commodityLines
})

export const identifiedGerminalBovineLine = {
  ...germinalBovineLine,
  quantity: '12',
  totalGrossWeight: '12.5',
  numberOfPackages: '3',
  donorNameOrId: 'Donor 7',
  collectionDate: { day: '27', month: '3', year: '2026' }
}

export const expectRefusedToNotificationList = (response, request, line) => {
  expect(response).toEqual({ redirect: dashboardPath() })
  expectOneLogged(
    request.logger,
    journeyLineLogged({ level: 'info', ...line, setId: SET_ID })
  )
}
