import {
  referenceDataUrl,
  requestReferenceData
} from '../../../../services/reference-data/request.js'
import { fetchCommoditySearch } from '../../../../services/commodity-search/client.js'

export const fetchCommodities = (term, paging) =>
  fetchCommoditySearch(
    { path: '/commodities', operation: 'search-commodities' },
    term,
    paging
  )

export const checkSpecies = (lines) =>
  requestReferenceData(
    'check-species',
    referenceDataUrl('/commodities/species-check'),
    { method: 'POST', body: JSON.stringify({ lines }) }
  )
