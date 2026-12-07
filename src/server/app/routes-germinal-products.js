import {
  allRoutes,
  dispatchPages
} from './sets/germinal-products/journeys/linear/features/index.js'
import { featureEvaluationBindings } from './sets/germinal-products/journeys/linear/features/evaluation.js'
import { originPage } from './sets/germinal-products/journeys/linear/features/origin/page.js'
import { notificationActionSlugs } from './sets/germinal-products/journeys/linear/features/notification-actions/notification-action-slugs.js'
import { REVIEW_SLUG } from './sets/germinal-products/journeys/linear/features/check-answers/page.js'
import {
  FLOW_ONLY_KEYS,
  sections
} from './sets/germinal-products/journeys/linear/flow/flow.js'
import { taskRows } from './sets/germinal-products/journeys/linear/flow/task-rows.js'
import { sectionCaptionOf } from './sets/germinal-products/journeys/linear/flow/section-captions/index.js'
import { stripLabel } from './sets/germinal-products/journeys/linear/flow/strip-label/index.js'
import {
  LAYOUT,
  SESSION_COOKIE_NAMES
} from './sets/germinal-products/journeys/linear/config.js'
import * as germinalProductsObligationSet from './sets/germinal-products/obligations/index.js'
import * as commodities from './sets/germinal-products/services/commodities/index.js'
import { configureCommodityReference } from './services/persistence/records/notification-mapper/commodity-reference.js'
import { buildSetPlugin } from './set-plugin.js'
import { SET_BASE, SET_ID } from './sets/germinal-products/set.js'

export const germinalProducts = buildSetPlugin({
  setId: SET_ID,
  setBase: SET_BASE,
  obligationSet: germinalProductsObligationSet,
  featureEvaluationBindings,
  dispatchPages,
  allRoutes,
  sessionCookieNames: SESSION_COOKIE_NAMES,
  stripLabel,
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
