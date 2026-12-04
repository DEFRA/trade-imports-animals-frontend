import { hubPath, pagePath } from '../../../../../../../../shared/paths.js'
import {
  AMEND,
  DRAFT,
  SUBMITTED
} from '../../../../../../../../engine/index.js'
import {
  CYA_SLUG,
  sharedCopy,
  TRAIL_START,
  withTrail
} from '../../../../../../../../shared/kit.js'
import { notificationActionSlugs } from '../../../../../../../../shared/notification-action-slugs.js'

export const rowActions = (journey) => {
  const labels = sharedCopy.notificationActions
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
        text: labels.view.text,
        href: withTrail(pagePath(journey.journeyId, CYA_SLUG), [
          TRAIL_START.dashboard
        ])
      },
      {
        text: labels.amend.text,
        href: pagePath(journey.journeyId, notificationActionSlugs.amend)
      },
      copyAction,
      deleteAction
    ]
  }
  if (journey.status === DRAFT) {
    return [
      {
        text: labels.resume.text,
        href: hubPath(journey.journeyId)
      },
      copyAction,
      deleteAction
    ]
  }
  if (journey.status === AMEND) {
    return [
      {
        text: labels.resume.text,
        href: hubPath(journey.journeyId)
      },
      copyAction,
      {
        text: labels.cancelAmend.text,
        href: pagePath(journey.journeyId, notificationActionSlugs.cancelAmend)
      },
      deleteAction
    ]
  }
  return []
}
