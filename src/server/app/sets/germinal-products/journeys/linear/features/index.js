import * as addresses from './addresses/controller.js'
import * as addressReturn from './addresses/address-return/controller.js'
import * as partyEdit from './addresses/party-edit/party-edit.controller.js'
import * as partyPicker from './addresses/party-picker/party-picker.controller.js'
import * as dashboard from './dashboard/controller.js'
import * as hub from './hub/controller.js'
import * as origin from './origin/controller.js'

/** The pages whose page-side `collects` build the obligation->page index. */
export const dispatchPages = [origin.meta, addresses.meta]

export const allRoutes = [
  ...dashboard.routes,
  ...hub.routes,
  ...origin.routes,
  ...addresses.routes,
  ...partyPicker.routes,
  ...addressReturn.routes,
  ...partyEdit.routes
]
