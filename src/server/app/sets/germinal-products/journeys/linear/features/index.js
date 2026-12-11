import * as addresses from './addresses/controller.js'
import * as amend from './amend/controller.js'
import * as cancelAmend from './cancel-amend/controller.js'
import * as deleteNotification from './delete-notification/controller.js'
import * as notificationActions from './notification-actions/controller.js'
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
import * as documents from './documents/controller.js'
import * as deleteDocument from './documents/delete/controller.js'
import * as hub from './hub/controller.js'
import * as importReason from './import-reason/controller.js'
import * as origin from './origin/controller.js'
import * as portOfEntry from './transport/port-of-entry/port-of-entry.controller.js'
import * as transitCountries from './transport/transit-countries/transit-countries.controller.js'
import * as transporters from './transport/transporters/transporters.controller.js'
import * as transporterAdd from './transport/transporter-add/transporter-add.controller.js'
import * as commercialTransporterDetails from './transport/commercial-transporter-details/commercial-transporter-details.controller.js'
import * as privateTransporterDetails from './transport/private-transporter-details/private-transporter-details.controller.js'

/** The pages whose page-side `collects` build the obligation->page index. */
export const dispatchPages = [
  origin.meta,
  commodities.meta,
  consignmentDetails.meta,
  identification.meta,
  importReason.meta,
  documents.meta,
  addresses.meta,
  portOfEntry.meta,
  transitCountries.meta,
  transporters.meta,
  declaration.meta
]

export const allRoutes = [
  ...dashboard.routes,
  ...cya.routes,
  ...amend.routes,
  ...cancelAmend.routes,
  ...notificationActions.routes,
  ...deleteNotification.routes,
  ...hub.routes,
  ...origin.routes,
  ...commodities.routes,
  ...consignmentDetails.routes,
  ...identification.routes,
  ...importReason.routes,
  ...documents.routes,
  ...deleteDocument.routes,
  ...addresses.routes,
  ...partyPicker.routes,
  ...addressReturn.routes,
  ...partyEdit.routes,
  ...portOfEntry.routes,
  ...transitCountries.routes,
  ...transporters.routes,
  ...transporterAdd.routes,
  ...commercialTransporterDetails.routes,
  ...privateTransporterDetails.routes,
  ...declaration.routes,
  ...confirmation.routes
]
