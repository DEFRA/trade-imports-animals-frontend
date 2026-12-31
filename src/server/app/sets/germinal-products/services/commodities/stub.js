import { germinalCommodityGroups } from '../../../../services/_capture/fixtures.js'
import { searchGroups } from '../../../../services/commodity-search/stub-matcher.js'

export const searchGerminalCommodities = (term, paging) =>
  searchGroups(germinalCommodityGroups, term, paging)
