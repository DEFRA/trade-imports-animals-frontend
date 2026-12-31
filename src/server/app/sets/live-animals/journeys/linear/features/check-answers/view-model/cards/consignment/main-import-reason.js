import * as countries from '../../../../../../../../../services/countries/index.js'
import * as importReasonPurpose from '../../../../../../../../../services/import-reason-purpose/index.js'
import * as ports from '../../../../../../../../../services/ports/index.js'
import { copyFor } from '../../../../../../../../../shared/copy.js'
import { importReasonPage } from '../../../../import-reason/page.js'
import { copy as en } from '../../../copy/copy.en.js'
import { copy as cy } from '../../../copy/copy.cy.js'
import { changeAction, editableActions } from '../../rows/change-link.js'
import { row } from '../../rows/summary-row.js'
import { dayMonthYearText } from '../../../../../../../../../shared/kit.js'

const copy = copyFor({ en, cy })

const destinationCountryRows = async (answers, scope) =>
  scope.has('destinationCountry')
    ? [
        row(
          copy.rows.destinationCountry,
          await countries.countryDisplayLabel(answers.destinationCountry)
        )
      ]
    : []

const exitDateRows = (answers, scope) =>
  scope.has('exitDate')
    ? [row(copy.rows.exitDate, dayMonthYearText(answers.exitDate))]
    : []

const portLabelOf = async (answers) =>
  (await ports.label(answers.portOfExit)) ?? answers.portOfExit

const portRows = async (answers, scope) =>
  scope.has('portOfExit')
    ? [row(copy.rows.portOfExit, await portLabelOf(answers))]
    : []

const transitExitRows = async (answers, scope) => [
  ...(await portRows(answers, scope)),
  ...(await destinationCountryRows(answers, scope))
]

const otherExitRows = async (answers, scope) => [
  ...(await destinationCountryRows(answers, scope)),
  ...exitDateRows(answers, scope),
  ...(await portRows(answers, scope))
]

const exitRows = (answers, scope) =>
  answers.reasonForImport === 'transit'
    ? transitExitRows(answers, scope)
    : otherExitRows(answers, scope)

const purposeRows = (answers, scope) =>
  scope.has('purposeInInternalMarket')
    ? [
        row(
          copy.rows.purpose,
          importReasonPurpose.purposeLabel(answers.purposeInInternalMarket) ??
            ''
        )
      ]
    : []

export const mainImportReasonCard = async ({
  journeyId,
  changeLinkTrail,
  answers,
  scope,
  readOnly
}) => ({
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
    ...purposeRows(answers, scope),
    ...(await exitRows(answers, scope))
  ]
})
