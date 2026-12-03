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
import { documentsPage } from '../../features/documents/page.js'
import { importReasonPage } from '../../features/import-reason/page.js'
import { originPage } from '../../features/origin/page.js'
import {
  commercialTransporterDetailsPage,
  portOfEntryPage,
  privateTransporterDetailsPage,
  transitCountriesPage,
  transporterAddPage,
  transportersPage
} from '../../features/transport/page.js'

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
  { id: 'addresses', pages: [addressesPage] },
  { id: 'movement', pages: [transitCountriesPage] },
  { id: 'transportAndArrival', pages: [portOfEntryPage, transportersPage] },
  {
    id: 'newTransporter',
    pages: [
      transporterAddPage,
      commercialTransporterDetailsPage,
      privateTransporterDetailsPage
    ]
  },
  { id: 'documents', pages: [documentsPage] }
]

export const sectionCaptionOf = buildSectionCaptionLookup(captionSections, copy)
