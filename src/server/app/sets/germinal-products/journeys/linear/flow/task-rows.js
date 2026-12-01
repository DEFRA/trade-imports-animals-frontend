import { hasAnyCommodityLine } from '../../../../../shared/consignment-details-page/lines.js'
import { addressesPage } from '../features/addresses/page.js'
import {
  commoditiesPage,
  consignmentDetailsPage,
  identificationPage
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
        except: [
          'quantity',
          'numberOfPackages',
          'totalGrossWeight',
          'donorNameOrId',
          'collectionDate',
          'productionDate',
          'identificationMark'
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
    parts: [
      {
        collection: 'commodityLines',
        only: [
          'donorNameOrId',
          'collectionDate',
          'productionDate',
          'identificationMark'
        ]
      }
    ],
    conditional: true,
    applies: hasAnyCommodityLine
  },
  { id: 'addresses', pages: [addressesPage] }
]
