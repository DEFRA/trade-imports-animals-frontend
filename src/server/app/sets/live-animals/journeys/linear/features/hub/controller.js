import { overviewPageController } from '../../../../../../shared/overview-page/controller.js'
import { copyFor } from '../../../../../../shared/copy.js'
import { linesOf } from '../../../../../../shared/consignment-details-page/lines.js'
import { TEMPLATES } from '../../config.js'
import { notificationViewPage } from '../check-answers/page.js'
import { groupedTotalOfLines } from '../commodities/lines.js'
import { hubPage } from './page.js'
import { copy as en } from './copy/copy.en.js'
import { copy as cy } from './copy/copy.cy.js'

const commodityTotalsOf = (answers, evaluation) => {
  const lines = linesOf(answers, evaluation)
  return {
    animals: groupedTotalOfLines(lines, 'numberOfAnimalsQuantity') ?? 0,
    packages:
      lines.length === 0 ? 0 : groupedTotalOfLines(lines, 'numberOfPackages')
  }
}

export const { routes } = overviewPageController({
  copy: copyFor({ en, cy }),
  view: `${TEMPLATES}/features/hub/template`,
  page: hubPage,
  reviewPage: notificationViewPage,
  commodityTotalsOf
})
