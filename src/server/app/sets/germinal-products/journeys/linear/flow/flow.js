import { STORED_SEARCH_ROWS } from '../../../../../shared/commodity-search-page/selection/rows.js'
import {
  JUST_ADDED_TRANSPORTER_NAME,
  TRANSPORTER_ADD_IN_PROGRESS,
  TRANSPORTER_TYPE_CHOSEN,
  TRANSPORTER_TYPE_RESTART
} from '../../../../../shared/transport-pages/transporter-add-session.js'
import { addressesPage } from '../features/addresses/page.js'
import { notificationViewPage } from '../features/check-answers/page.js'
import { confirmationPage } from '../features/confirmation/page.js'
import { dashboardPage } from '../features/dashboard/page.js'
import { declarationPage } from '../features/declaration/page.js'
import { documentsPage } from '../features/documents/page.js'
import {
  commoditiesPage,
  consignmentDetailsPage,
  identificationPage
} from '../features/commodities/page.js'
import { importReasonPage } from '../features/import-reason/page.js'
import { originPage } from '../features/origin/page.js'
import {
  portOfEntryPage,
  transitCountriesPage,
  transportersPage
} from '../features/transport/page.js'

export const FLOW_ONLY_KEYS = [
  'declaration',
  STORED_SEARCH_ROWS,
  TRANSPORTER_ADD_IN_PROGRESS,
  JUST_ADDED_TRANSPORTER_NAME,
  TRANSPORTER_TYPE_RESTART,
  TRANSPORTER_TYPE_CHOSEN
]

export const sections = [
  {
    id: 'start',
    pages: [dashboardPage]
  },
  {
    id: 'about-the-consignment',
    pages: [originPage, commoditiesPage, importReasonPage]
  },
  {
    id: 'description-of-the-goods',
    pages: [consignmentDetailsPage, identificationPage]
  },
  {
    id: 'transport-and-arrival',
    pages: [portOfEntryPage, transitCountriesPage, transportersPage]
  },
  {
    id: 'documents',
    pages: [documentsPage]
  },
  {
    id: 'consignment-parties',
    pages: [addressesPage]
  },
  {
    id: 'review',
    gate: (scope) => scope.readyForCheckYourAnswers,
    pages: [notificationViewPage, declarationPage, confirmationPage]
  }
]

export const allFlowPages = sections.flatMap((section) =>
  section.pages.map((page) => ({ ...page, sectionId: section.id }))
)
