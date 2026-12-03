import * as countries from '../../../services/countries/index.js'
import { changeAction, editableActions } from '../rows/change-link.js'
import { row } from '../rows/summary-row.js'

/**
 * The origin of import card of a set's review.
 *
 * @param {object} binding
 * @param {object} binding.copy - the set's review copy.
 * @param {object} binding.originPage - the page that collects the answers.
 * @returns {Function} `({ journeyId, changeLinkTrail, answers, readOnly }) =>
 * Promise<object>`, the card.
 */
export const originOfImportCardOf =
  ({ copy, originPage }) =>
  async ({ journeyId, changeLinkTrail, answers, readOnly }) => ({
    id: 'originOfImport',
    title: copy.cards.originOfImport,
    ...editableActions({
      readOnly,
      actions: changeAction(
        { journeyId, changeLinkTrail },
        originPage.slug,
        copy.hidden.cards.originOfImport
      )
    }),
    rows: [
      row(
        copy.rows.countryOfOrigin,
        (await countries.countryDisplayLabel(
          answers.countryOfOriginSubdivisionCode || answers.countryOfOrigin
        )) ?? ''
      ),
      row(copy.rows.regionCode, answers.regionOfOriginCode),
      row(copy.rows.internalReference, answers.internalReferenceNumber)
    ]
  })
