import { pageRoutePath } from '../paths.js'
import * as kit from '../kit.js'

export const confirmationRoutes = ({ page, get, post }) => [
  {
    method: 'GET',
    path: pageRoutePath(page.slug),
    options: kit.pageRouteOptions(page),
    handler: get
  },
  {
    method: 'POST',
    path: pageRoutePath(page.slug),
    options: kit.pageRouteOptions(page),
    handler: post
  }
]
