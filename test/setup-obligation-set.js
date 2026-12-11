import { configureFulfilmentRegistry } from '../src/server/app/bridge/fulfilment-registry.js'
import { configureReadyForCheckYourAnswers } from '../src/server/app/bridge/readiness-config.js'
import {
  readyForCheckYourAnswers,
  rowStatus
} from '../src/server/app/flow/section-status.js'
import {
  entryGuardTarget,
  insTypeQuestionUrl
} from '../src/server/app/flow/entry-guard.js'
import { configureObligationSet } from '../src/server/app/model/obligations/manifest.js'
import { configureCommodityReference } from '../src/server/app/services/persistence/records/notification-mapper/commodity-reference.js'
import { featureEvaluationBindings } from '../src/server/app/sets/live-animals/journeys/linear/features/evaluation.js'
import * as liveAnimalsObligationSet from '../src/server/app/sets/live-animals/obligations/index.js'
import * as commodities from '../src/server/app/sets/live-animals/services/commodities/index.js'
import { configureJourneyFlow } from '../src/server/app/flow/journey-flow.js'
import {
  FLOW_ONLY_KEYS,
  sections
} from '../src/server/app/sets/live-animals/journeys/linear/flow/flow.js'
import { taskRows } from '../src/server/app/sets/live-animals/journeys/linear/flow/task-rows.js'
import { sectionCaptionOf } from '../src/server/app/sets/live-animals/journeys/linear/flow/section-captions/index.js'
import { originPage } from '../src/server/app/sets/live-animals/journeys/linear/features/origin/page.js'
import { notificationActionSlugs } from '../src/server/app/sets/live-animals/journeys/linear/features/notification-actions/notification-action-slugs.js'
import { REVIEW_SLUG } from '../src/server/app/sets/live-animals/journeys/linear/features/check-answers/page.js'
import { LAYOUT } from '../src/server/app/sets/live-animals/journeys/linear/config.js'
import { registerSetMount } from '../src/server/app/shared/set-context.js'
import { SET_BASE, SET_ID } from '../src/server/app/sets/live-animals/set.js'

registerSetMount(SET_ID, SET_BASE)

configureObligationSet(SET_ID, liveAnimalsObligationSet)
configureFulfilmentRegistry(SET_ID, featureEvaluationBindings)
configureReadyForCheckYourAnswers(SET_ID, readyForCheckYourAnswers)
configureCommodityReference(SET_ID, commodities)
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
  sectionCaption: sectionCaptionOf
})
