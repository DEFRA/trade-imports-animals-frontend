import { pageRoutePath } from '../paths.js'
import * as kit from '../kit.js'

export const confirmationRoutes = ({ slug, page, get, post }) => [
  {
    method: 'GET',
    path: pageRoutePath(slug),
    options: kit.pageRouteOptions(page),
    handler: get
  },
  {
    method: 'POST',
    path: pageRoutePath(slug),
    options: kit.pageRouteOptions(page),
    handler: post
  }
]
