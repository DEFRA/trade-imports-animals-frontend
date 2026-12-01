import { addressesPage } from '../features/addresses/page.js'
import { commoditiesPage } from '../features/commodities/page.js'
import { importReasonPage } from '../features/import-reason/page.js'
import { originPage } from '../features/origin/page.js'

export const taskRows = [
  { id: 'origin', pages: [originPage] },
  { id: 'commodities', pages: [commoditiesPage] },
  { id: 'importReason', pages: [importReasonPage] },
  { id: 'addresses', pages: [addressesPage] }
]
