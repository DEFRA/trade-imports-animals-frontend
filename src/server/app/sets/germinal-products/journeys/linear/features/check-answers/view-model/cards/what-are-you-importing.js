import { copyFor } from '../../../../../../../../shared/copy.js'
import { linesOf } from '../../../../../../../../shared/consignment-details-page/lines.js'
import { buildSelectedCommodityRows } from '../../../../../../../../shared/consignment-details-page/view-model/selected-commodity-rows.js'
import { speciesDisplayName } from '../../../../../../../../shared/commodity-search-page/species-label.js'
import {
  changeAction,
  editableActions
} from '../../../../../../../../shared/review-page/rows/change-link.js'
import { row } from '../../../../../../../../shared/review-page/rows/summary-row.js'
import { listsSpeciesIndividually } from '../../../../../../services/commodities/index.js'
import { commoditiesPage } from '../../../commodities/page.js'
import { copy as en } from '../../copy/copy.en.js'
import { copy as cy } from '../../copy/copy.cy.js'

const copy = copyFor({ en, cy })

const commaSeparated = (values) => values.filter(Boolean).join(', ')

export const whatAreYouImportingCard = ({
  journeyId,
  changeLinkTrail,
  answers,
  evaluation,
  readOnly
}) => {
  const selected = buildSelectedCommodityRows(
    linesOf(answers, evaluation),
    listsSpeciesIndividually
  )
  const entries = selected.flatMap(({ lines }) =>
    lines.map(({ entry }) => entry)
  )
  return {
    id: 'whatAreYouImporting',
    title: copy.cards.whatAreYouImporting,
    ...editableActions({
      readOnly,
      actions: changeAction(
        { journeyId, changeLinkTrail },
        commoditiesPage.slug,
        copy.hidden.cards.whatAreYouImporting
      )
    }),
    rows: [
      row(
        copy.rows.commodityCode,
        commaSeparated(selected.map(({ code }) => code))
      ),
      row(
        copy.rows.speciesCommonName,
        commaSeparated(entries.map((entry) => entry.speciesCommonName))
      ),
      row(copy.rows.species, commaSeparated(entries.map(speciesDisplayName)))
    ]
  }
}
