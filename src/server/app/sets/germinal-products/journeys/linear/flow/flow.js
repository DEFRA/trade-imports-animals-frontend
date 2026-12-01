import { STORED_SEARCH_ROWS } from '../../../../../shared/commodity-search-page/selection/rows.js'
import { addressesPage } from '../features/addresses/page.js'
import { dashboardPage } from '../features/dashboard/page.js'
import {
  commoditiesPage,
  consignmentDetailsPage,
  identificationPage
} from '../features/commodities/page.js'
import { importReasonPage } from '../features/import-reason/page.js'
import { originPage } from '../features/origin/page.js'

export const FLOW_ONLY_KEYS = [STORED_SEARCH_ROWS]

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
    id: 'consignment-parties',
    pages: [addressesPage]
  }
]

export const allFlowPages = sections.flatMap((section) =>
  section.pages.map((page) => ({ ...page, sectionId: section.id }))
)
