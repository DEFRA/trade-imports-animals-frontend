import { addressesPage } from '../features/addresses/page.js'
import {
  commoditiesPage,
  consignmentDetailsPage
} from '../features/commodities/page.js'
import { importReasonPage } from '../features/import-reason/page.js'
import { originPage } from '../features/origin/page.js'

export const taskRows = [
  { id: 'origin', pages: [originPage] },
  {
    id: 'commodities',
    pages: [commoditiesPage],
    parts: [
      {
        collection: 'commodityLines',
        except: ['quantity', 'numberOfPackages', 'totalGrossWeight']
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
  { id: 'addresses', pages: [addressesPage] }
]
