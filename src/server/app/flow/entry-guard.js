import {
  createPath,
  dashboardPath,
  hubPath,
  pagePath,
  setBase
} from '../shared/paths.js'
import { isAnswered } from '../lib/answered.js'
import { get } from '../engine/index.js'
import { notificationActionSlugs } from '../shared/notification-action-slugs.js'
import { currentSetId } from '../shared/set-context.js'
import { SYSTEM_POPULATED } from '../bridge/obligation-source.js'
import { obligationByName } from '../model/obligations/manifest.js'
import { journeyEntryPage } from './journey-flow.js'
import { buildInsFrontendUrl } from '../../common/helpers/frontend-url.js'
import { countEventInBackground } from '../../common/helpers/metrics/publish-metrics.js'
import { journeyLogArguments } from '../../common/helpers/logging/journey-log-arguments.js'

const journeyPrefix = () => `${setBase()}/notifications/`
const ACTION_SLUGS = new Set(Object.values(notificationActionSlugs))

export const guardedJourneyPath = (path) => {
  const prefix = journeyPrefix()
  if (!path.startsWith(prefix) || path === createPath()) {
    return false
  }
  const [journeyId, ...slugParts] = path.slice(prefix.length).split('/')
  const slug = slugParts.join('/')
  if (ACTION_SLUGS.has(slug)) {
    return false
  }
  const entrySlug = journeyEntryPage().slug
  const isEntrySurface = slug === entrySlug || slug.startsWith(`${entrySlug}/`)
  return Boolean(journeyId) && !isEntrySurface
}

const userEntered = (key) => {
  const obligation = obligationByName(key)
  return obligation !== undefined && !SYSTEM_POPULATED.has(key)
}

export const hasCommittedNotificationAnswers = (answers) =>
  Object.entries(answers ?? {}).some(
    ([key, value]) => userEntered(key) && isAnswered(value)
  )

export const leaveJourneyLink = (journey, answers) =>
  hasCommittedNotificationAnswers(answers)
    ? hubPath(journey.journeyId)
    : dashboardPath()

export const insTypeQuestionUrl = (journeyId) => {
  const query = new URLSearchParams({
    'notification-id': journeyId,
    'current-notification-type': currentSetId()
  })
  return buildInsFrontendUrl(`/notification-type?${query.toString()}`)
}

export const entryGuardTarget = async (request, h) => {
  if (!guardedJourneyPath(request.path)) {
    return null
  }
  const { journey, answers } = await get(request, h)
  if (hasCommittedNotificationAnswers(answers)) {
    return null
  }
  request.logger.info(
    ...journeyLogArguments(
      { journeyId: journey.journeyId, setId: currentSetId() },
      'No answer entered, sent to the first page'
    )
  )
  countEventInBackground('journey.entry.redirect')
  return pagePath(request.params.journeyId, journeyEntryPage().slug)
}
