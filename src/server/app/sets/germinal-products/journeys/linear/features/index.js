import * as dashboard from './dashboard/controller.js'
import * as hub from './hub/controller.js'
import * as origin from './origin/controller.js'

/** The pages whose page-side `collects` build the obligation->page index. */
export const dispatchPages = [origin.meta]

export const allRoutes = [...dashboard.routes, ...hub.routes, ...origin.routes]
