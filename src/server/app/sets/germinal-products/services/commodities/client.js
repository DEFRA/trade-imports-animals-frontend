import { fetchCommoditySearch } from '../../../../services/commodity-search/client.js'

export const fetchGerminalCommodities = (term, paging) =>
  fetchCommoditySearch(
    {
      path: '/commodities/germinal',
      operation: 'search-germinal-commodities'
    },
    term,
    paging
  )
