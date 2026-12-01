import {
  createRoutePath,
  dashboardRoutePath,
  startRoutePath
} from '../../../../../../shared/paths.js'
import { TEMPLATES } from '../../config.js'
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
  notificationListContext,
  openNewNotification
} from '../../../../../../shared/notification-list/list.js'
import { dashboardPage } from './page.js'
import { notificationActionsPage } from '../notification-actions/page.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

const view = `${TEMPLATES}/features/dashboard/template`

const copy = copyFor({ en, cy })

export const renderDashboard = async (
  request,
  h,
  { recoverableError = false } = {}
) =>
  h.view(view, {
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
    startPlace: TRAIL_START.dashboard
  })

const startGet = async (request, h) =>
  (
    await openNewNotification(request, h, {
      startPlace: TRAIL_START.ins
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
    options: pageRouteOptions(notificationActionsPage),
    handler: createPost
  },
  {
    method: 'GET',
    path: startRoutePath(),
    options: routeOptions,
    handler: startGet
  }
]
