import {
  allRoutes,
  dispatchPages
} from './sets/live-animals/journeys/linear/features/index.js'
import { featureEvaluationBindings } from './sets/live-animals/journeys/linear/features/evaluation.js'
import {
  FLOW_ONLY_KEYS,
  sections
} from './sets/live-animals/journeys/linear/flow/flow.js'
import { taskRows } from './sets/live-animals/journeys/linear/flow/task-rows.js'
import { sectionCaptionOf } from './sets/live-animals/journeys/linear/flow/section-captions/index.js'
import { originPage } from './sets/live-animals/journeys/linear/features/origin/page.js'
import { notificationActionSlugs } from './sets/live-animals/journeys/linear/features/notification-actions/notification-action-slugs.js'
import { REVIEW_SLUG } from './sets/live-animals/journeys/linear/features/check-answers/page.js'
import {
  LAYOUT,
  SESSION_COOKIE_NAMES
} from './sets/live-animals/journeys/linear/config.js'
import * as liveAnimalsObligationSet from './sets/live-animals/obligations/index.js'
import * as commodities from './sets/live-animals/services/commodities/index.js'
import { configureCommodityReference } from './services/persistence/records/notification-mapper/commodity-reference.js'
import { buildSetPlugin } from './set-plugin.js'
import { SET_BASE, SET_ID } from './sets/live-animals/set.js'

export const liveAnimals = buildSetPlugin({
  setId: SET_ID,
  setBase: SET_BASE,
  obligationSet: liveAnimalsObligationSet,
  featureEvaluationBindings,
  dispatchPages,
  allRoutes,
  sessionCookieNames: SESSION_COOKIE_NAMES,
  flowConfig: {
    sections,
    taskRows,
    flowOnlyKeys: FLOW_ONLY_KEYS,
    entryPage: originPage,
    actionSlugs: notificationActionSlugs,
    reviewSlug: REVIEW_SLUG,
    layout: LAYOUT,
    sectionCaption: sectionCaptionOf
  },
  configureSet: (setId) => {
    configureCommodityReference(setId, commodities)
  }
})
