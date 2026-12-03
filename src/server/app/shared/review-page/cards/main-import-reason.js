import * as countries from '../../../services/countries/index.js'
import * as importReasonPurpose from '../../../services/import-reason-purpose/index.js'
import * as ports from '../../../services/ports/index.js'
import { changeAction, editableActions } from '../rows/change-link.js'
import { row } from '../rows/summary-row.js'
import { dateText } from '../rows/value-text.js'

const destinationCountryRows = async (copy, answers, scope) =>
  scope.has('destinationCountry')
    ? [
        row(
          copy.rows.destinationCountry,
          await countries.countryDisplayLabel(answers.destinationCountry)
        )
      ]
    : []

const exitDateRows = (copy, answers, scope) =>
  scope.has('exitDate')
    ? [row(copy.rows.exitDate, dateText(answers.exitDate))]
    : []

const portLabelOf = async (answers) =>
  (await ports.label(answers.portOfExit)) ?? answers.portOfExit

const portRows = async (copy, answers, scope) =>
  scope.has('portOfExit')
    ? [row(copy.rows.portOfExit, await portLabelOf(answers))]
    : []

const transitExitRows = async (copy, answers, scope) => [
  ...(await portRows(copy, answers, scope)),
  ...(await destinationCountryRows(copy, answers, scope))
]

const otherExitRows = async (copy, answers, scope) => [
  ...(await destinationCountryRows(copy, answers, scope)),
  ...exitDateRows(copy, answers, scope),
  ...(await portRows(copy, answers, scope))
]

const exitRows = (copy, answers, scope) =>
  answers.reasonForImport === 'transit'
    ? transitExitRows(copy, answers, scope)
    : otherExitRows(copy, answers, scope)

const purposeRows = (copy, answers, scope) =>
  scope.has('purposeInInternalMarket')
    ? [
        row(
          copy.rows.purpose,
          importReasonPurpose.purposeLabel(answers.purposeInInternalMarket) ??
            ''
        )
      ]
    : []

/**
 * The main import reason card of a set's review.
 *
 * @param {object} binding
 * @param {object} binding.copy - the set's review copy.
 * @param {object} binding.importReasonPage - the page that collects the answers.
 * @returns {Function} `({ journeyId, changeLinkTrail, answers, scope,
 * readOnly }) => Promise<object>`, the card.
 */
export const mainImportReasonCardOf =
  ({ copy, importReasonPage }) =>
  async ({ journeyId, changeLinkTrail, answers, scope, readOnly }) => ({
    id: 'mainImportReason',
    title: copy.cards.mainImportReason,
    ...editableActions({
      readOnly,
      actions: changeAction(
        { journeyId, changeLinkTrail },
        importReasonPage.slug,
        copy.hidden.cards.mainImportReason
      )
    }),
    rows: [
      row(
        copy.rows.mainImportReason,
        importReasonPurpose.reasonLabel(answers.reasonForImport) ?? ''
      ),
      ...purposeRows(copy, answers, scope),
      ...(await exitRows(copy, answers, scope))
    ]
  })
