import { REVIEW_SLUG } from '../../../check-answers/page.js'
import { journeyCopy } from '../../../journey-copy/journey-copy.js'
import { hubPath, pagePath } from '../../../../../../../../shared/paths.js'
import {
  AMEND,
  DRAFT,
  SUBMITTED
} from '../../../../../../../../engine/index.js'
import { TRAIL_START, withTrail } from '../../../../../../../../shared/kit.js'
import { copyFor } from '../../../../../../../../shared/copy.js'
import { notificationActionSlugs } from '../../../notification-actions/notification-action-slugs.js'
import { copy as en } from '../../copy/copy.en.js'
import { copy as cy } from '../../copy/copy.cy.js'

export const rowActions = (journey) => {
  const labels = journeyCopy.notificationActions
  const rowLabels = copyFor({ en, cy }).actions
  const copyAction = {
    text: labels.copy.text,
    postAction: pagePath(journey.journeyId, notificationActionSlugs.copy),
    concurrencyToken: journey.concurrencyToken,
    copyOrigin: 'dashboard'
  }
  const deleteAction = {
    text: labels.delete.text,
    href: pagePath(journey.journeyId, notificationActionSlugs.delete)
  }
  if (journey.status === SUBMITTED) {
    return [
      {
        text: rowLabels.view,
        href: withTrail(pagePath(journey.journeyId, REVIEW_SLUG), [
          TRAIL_START.dashboard
        ])
      },
      {
        text: rowLabels.amend,
        href: pagePath(journey.journeyId, notificationActionSlugs.amend)
      },
      copyAction,
      deleteAction
    ]
  }
  if (journey.status === DRAFT) {
    return [
      {
        text: rowLabels.resume,
        href: hubPath(journey.journeyId)
      },
      copyAction,
      deleteAction
    ]
  }
  if (journey.status === AMEND) {
    return [
      {
        text: rowLabels.resume,
        href: hubPath(journey.journeyId)
      },
      copyAction,
      {
        text: rowLabels.cancelAmend,
        href: pagePath(journey.journeyId, notificationActionSlugs.cancelAmend)
      },
      deleteAction
    ]
  }
  return []
}
