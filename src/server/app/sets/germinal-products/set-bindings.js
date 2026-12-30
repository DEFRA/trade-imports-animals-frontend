import { configureCommodityReference } from '../../services/persistence/records/notification-mapper/commodity-reference.js'
import { featureEvaluationBindings } from './journeys/linear/features/evaluation.js'
import { originPage } from './journeys/linear/features/origin/page.js'
import { notificationActionSlugs } from './journeys/linear/features/notification-actions/notification-action-slugs.js'
import { REVIEW_SLUG } from './journeys/linear/features/check-answers/page.js'
import { FLOW_ONLY_KEYS, sections } from './journeys/linear/flow/flow.js'
import { taskRows } from './journeys/linear/flow/task-rows.js'
import { sectionCaptionOf } from './journeys/linear/flow/section-captions/index.js'
import { stripLabel } from './journeys/linear/flow/strip-label/index.js'
import { LAYOUT, SESSION_COOKIE_NAMES } from './journeys/linear/config.js'
import * as germinalProductsObligationSet from './obligations/index.js'
import * as commodities from './services/commodities/index.js'
import { SET_BASE, SET_ID } from './set.js'

export const germinalProductsBindings = {
  setId: SET_ID,
  setBase: SET_BASE,
  obligationSet: germinalProductsObligationSet,
  featureEvaluationBindings,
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
}
