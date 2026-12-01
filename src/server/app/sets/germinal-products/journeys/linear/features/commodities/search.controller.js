import { copyFor } from '../../../../../../shared/copy.js'
import { commoditySearchPageController } from '../../../../../../shared/commodity-search-page/controller.js'
import { lineFromResultRow } from '../../../../../../shared/commodity-search-page/selection/rows.js'
import { search } from '../../../../services/commodities/search.js'
import { commodityQuestionReturn } from './commodity-question-detour.js'
import { commoditiesPage as page } from './page.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

export const { meta, routes } = commoditySearchPageController({
  page,
  copy: copyFor({ en, cy }).search,
  search,
  seedLine: lineFromResultRow,
  honouredReturnOf: (request) => commodityQuestionReturn(request).honouredReturn
})
