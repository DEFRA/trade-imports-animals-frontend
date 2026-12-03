import { hasAnyCommodityLine } from '../../../../../shared/consignment-details-page/lines.js'
import { addressesPage } from '../features/addresses/page.js'
import {
  commoditiesPage,
  consignmentDetailsPage,
  identificationPage
} from '../features/commodities/page.js'
import {
  IDENTIFIER_FIELDS,
  everySpeciesIsIdentified
} from '../features/commodities/identified-species.js'
import { documentsPage } from '../features/documents/page.js'
import { importReasonPage } from '../features/import-reason/page.js'
import { originPage } from '../features/origin/page.js'
import {
  portOfEntryPage,
  transitCountriesPage,
  transportersPage
} from '../features/transport/page.js'

export const taskRows = [
  { id: 'origin', pages: [originPage] },
  {
    id: 'commodities',
    pages: [commoditiesPage],
    parts: [
      {
        collection: 'commodityLines',
        except: [
          'quantity',
          'numberOfPackages',
          'totalGrossWeight',
          ...IDENTIFIER_FIELDS
        ]
      }
    ]
  },
  { id: 'importReason', pages: [importReasonPage] },
  {
    id: 'consignmentDetails',
    pages: [consignmentDetailsPage],
    parts: [
      {
        collection: 'commodityLines',
        only: ['quantity', 'numberOfPackages', 'totalGrossWeight']
      }
    ]
  },
  {
    id: 'identification',
    pages: [identificationPage],
    parts: [{ collection: 'commodityLines', only: IDENTIFIER_FIELDS }],
    conditional: true,
    applies: hasAnyCommodityLine,
    extraAnswerGiven: everySpeciesIsIdentified
  },
  { id: 'arrivalDetails', pages: [portOfEntryPage] },
  { id: 'transitCountries', pages: [transitCountriesPage], conditional: true },
  { id: 'transporter', pages: [transportersPage] },
  { id: 'documents', pages: [documentsPage] },
  { id: 'addresses', pages: [addressesPage] }
]
