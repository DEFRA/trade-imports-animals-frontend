import { addressesPage } from '../features/addresses/page.js'
import { dashboardPage } from '../features/dashboard/page.js'
import { originPage } from '../features/origin/page.js'

export const FLOW_ONLY_KEYS = []

export const sections = [
  {
    id: 'start',
    pages: [dashboardPage]
  },
  {
    id: 'about-the-consignment',
    pages: [originPage]
  },
  {
    id: 'consignment-parties',
    pages: [addressesPage]
  }
]

export const allFlowPages = sections.flatMap((section) =>
  section.pages.map((page) => ({ ...page, sectionId: section.id }))
)
