import {
  createRoutePath,
  dashboardRoutePath,
  startRoutePath
} from '../../../../../../shared/paths.js'
import {
  pageRouteOptions,
  routeOptions,
  sharedCopy,
  surfaceClass,
  TRAIL_START
} from '../../../../../../shared/kit.js'
import { journeySectionCaption } from '../../../../../../flow/journey-flow.js'
import { copyFor } from '../../../../../../shared/copy.js'
import {
  NOTIFICATION_LIST_VIEW,
  notificationListContext,
  openNewNotification
} from '../../../../../../shared/notification-list/list.js'
import { germinalOpeningAnswers } from '../start/opening-answers.js'
import { dashboardPage } from './page.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

const copy = copyFor({ en, cy })

export const renderDashboard = async (
  request,
  h,
  { recoverableError = false } = {}
) =>
  h.view(NOTIFICATION_LIST_VIEW, {
    pageTitle: copy.title,
    caption: journeySectionCaption(dashboardPage.id),
    contentColumnClass: surfaceClass('display'),
    copy,
    sharedCopy,
    ...(await notificationListContext(request, copy)),
    recoverableError
  })

const listGet = async (request, h) => renderDashboard(request, h)

const createPost = async (request, h) =>
  openNewNotification(request, h, {
    startPlace: TRAIL_START.dashboard,
    openingAnswers: germinalOpeningAnswers
  })

const startGet = async (request, h) =>
  (
    await openNewNotification(request, h, {
      startPlace: TRAIL_START.ins,
      openingAnswers: germinalOpeningAnswers
    })
  ).header('Cache-Control', 'no-store')

export const routes = [
  {
    method: 'GET',
    path: dashboardRoutePath(),
    options: pageRouteOptions(dashboardPage),
    handler: listGet
  },
  {
    method: 'POST',
    path: createRoutePath(),
    options: pageRouteOptions(dashboardPage),
    handler: createPost
  },
  {
    method: 'GET',
    path: startRoutePath(),
    options: routeOptions,
    handler: startGet
  }
]
