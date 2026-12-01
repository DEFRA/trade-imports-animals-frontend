import { copyFor } from '../../../../../../../shared/copy.js'
import {
  commoditySearchPageController,
  SEARCH_FIELD
} from '../../../../../../../shared/commodity-search-page/controller.js'
import { lineFromResultRow } from '../../../../../../../shared/commodity-search-page/selection/rows.js'
import { commodityQuestionReturn } from '../commodity-question-detour.js'
import { commoditiesPage as page } from '../page.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'
import { search } from '../../../../../services/commodities/search.js'

const seedLine = (row) => ({
  ...lineFromResultRow(row),
  numberOfPackages: '',
  numberOfAnimalsQuantity: ''
})

const honouredReturnOf = (request) =>
  commodityQuestionReturn(request).honouredReturn

const searchPage = commoditySearchPageController({
  page,
  copy: copyFor({ en, cy }).search,
  search,
  seedLine,
  honouredReturnOf
})

export { SEARCH_FIELD }
export const { meta, routes } = searchPage
export const RESULTS_SLUG = searchPage.resultsSlug
