import { commodityGroups } from '../../../../services/_capture/fixtures.js'
import { searchGroups } from '../../../../services/commodity-search/stub-matcher.js'

export const COMMODITY_GROUPS = commodityGroups

const listedInStub = ({ code, latinName }) =>
  COMMODITY_GROUPS.some(
    (group) =>
      group.code === code &&
      group.species.some((species) => species.latinName === latinName)
  )

export const unlistedLinesInStub = (lines) =>
  lines.filter((line) => !listedInStub(line))

export const searchCommodities = (term, paging) =>
  searchGroups(COMMODITY_GROUPS, term, paging)
