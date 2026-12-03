import * as addresses from './addresses/controller.js'
import * as addressReturn from './addresses/address-return/controller.js'
import * as partyEdit from './addresses/party-edit/party-edit.controller.js'
import * as partyPicker from './addresses/party-picker/party-picker.controller.js'
import * as cya from './check-answers/controller.js'
import * as commodities from './commodities/search.controller.js'
import * as confirmation from './confirmation/controller.js'
import * as consignmentDetails from './commodities/consignment-details.controller.js'
import * as identification from './commodities/identification.controller.js'
import * as dashboard from './dashboard/controller.js'
import * as declaration from './declaration/controller.js'
import * as hub from './hub/controller.js'
import * as importReason from './import-reason/controller.js'
import * as origin from './origin/controller.js'

/** The pages whose page-side `collects` build the obligation->page index. */
export const dispatchPages = [
  origin.meta,
  commodities.meta,
  consignmentDetails.meta,
  identification.meta,
  importReason.meta,
  addresses.meta,
  declaration.meta
]

export const allRoutes = [
  ...dashboard.routes,
  ...cya.routes,
  ...hub.routes,
  ...origin.routes,
  ...commodities.routes,
  ...consignmentDetails.routes,
  ...identification.routes,
  ...importReason.routes,
  ...addresses.routes,
  ...partyPicker.routes,
  ...addressReturn.routes,
  ...partyEdit.routes,
  ...declaration.routes,
  ...confirmation.routes
]
