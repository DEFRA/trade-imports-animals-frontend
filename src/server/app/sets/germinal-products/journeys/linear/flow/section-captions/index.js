import { buildSectionCaptionLookup } from '../../../../../../flow/section-captions.js'
import { copyFor } from '../../../../../../shared/copy.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'
import { addressesPage } from '../../features/addresses/page.js'
import { dashboardPage } from '../../features/dashboard/page.js'
import {
  commoditiesPage,
  consignmentDetailsPage,
  identificationPage
} from '../../features/commodities/page.js'
import { importReasonPage } from '../../features/import-reason/page.js'
import { originPage } from '../../features/origin/page.js'

const copy = copyFor({ en, cy })

export const captionSections = [
  { id: 'dashboard', pages: [dashboardPage] },
  {
    id: 'aboutTheConsignment',
    pages: [originPage, commoditiesPage, importReasonPage]
  },
  {
    id: 'descriptionOfTheGoods',
    pages: [consignmentDetailsPage, identificationPage]
  },
  { id: 'addresses', pages: [addressesPage] }
]

export const sectionCaptionOf = buildSectionCaptionLookup(captionSections, copy)
