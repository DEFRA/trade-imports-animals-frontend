import { originPage } from '../features/origin/page.js'
import {
  animalIdentificationPage,
  commoditiesPage,
  consignmentDetailsPage
} from '../features/commodities/page.js'
import { everyIdentifyingLineHasAnimalCount } from '../features/commodities/lines.js'
import { hasAnyCommodityLine } from '../../../../../shared/consignment-details-page/lines.js'
import { everyAddressableAnimalHasPermanentAddress } from '../features/permanent-address/cards.js'
import { importReasonPage } from '../features/import-reason/page.js'
import { additionalDetailsPage } from '../features/additional-details/page.js'
import { documentsPage } from '../features/documents/page.js'
import { addressesPage } from '../features/addresses/page.js'
import { cphNumberPage } from '../features/cph-number/page.js'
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
          'animalIdentifiers',
          'numberOfAnimalsQuantity',
          'numberOfPackages'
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
        only: ['numberOfAnimalsQuantity', 'numberOfPackages']
      }
    ]
  },
  {
    id: 'animalIdentification',
    pages: [animalIdentificationPage],
    parts: [{ collection: 'commodityLines', only: ['animalIdentifiers'] }],
    conditional: true,
    applies: hasAnyCommodityLine,
    extraAnswerGiven: everyIdentifyingLineHasAnimalCount
  },
  { id: 'additionalDetails', pages: [additionalDetailsPage] },
  { id: 'arrivalDetails', pages: [portOfEntryPage] },
  { id: 'transitCountries', pages: [transitCountriesPage], conditional: true },
  { id: 'transporter', pages: [transportersPage] },
  { id: 'documents', pages: [documentsPage] },
  {
    id: 'addresses',
    pages: [addressesPage, cphNumberPage],
    extraAnswerGiven: everyAddressableAnimalHasPermanentAddress
  }
]

export const taskRowById = (id) => taskRows.find((row) => row.id === id)
