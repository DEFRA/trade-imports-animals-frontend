import { copyFor } from '../../../../../../../../../shared/copy.js'
import { copy as en } from '../../../copy/copy.en.js'
import { copy as cy } from '../../../copy/copy.cy.js'
import { transportersPage } from '../../../../transport/page.js'
import { addressParts } from '../../../../../../../../../shared/consignment-addresses/party-picker/view-model/address-lines.js'
import {
  changeAction,
  editableActions
} from '../../../../../../../../../shared/review-page/rows/change-link.js'
import { row } from '../../../../../../../../../shared/review-page/rows/summary-row.js'
import { escapeHtml } from '../../../../../../../../../../../shared/escape-html.js'
import { notApplicableCell } from '../../../../../../../../../shared/review-page/rows/value-text.js'

const copy = copyFor({ en, cy })

const activeTransporter = (answers, scope) => {
  if (scope.has('commercialTransporter')) {
    return answers.commercialTransporter
  }
  if (scope.has('privateTransporter')) {
    return answers.privateTransporter
  }
  return null
}

const transporterAddressRow = (transporter) => {
  const lines = addressParts(transporter?.address).map(escapeHtml)
  return {
    key: { text: copy.rows.address },
    value: lines.length ? { html: lines.join('<br>') } : notApplicableCell()
  }
}

const transporterRows = (transporter) => [
  row(copy.rows.name, transporter?.name),
  transporterAddressRow(transporter),
  row(copy.rows.country, transporter?.address?.country),
  row(copy.rows.approvalNumber, transporter?.approvalNumber)
]

export const transportDetailsCard = ({
  journeyId,
  changeLinkTrail,
  answers,
  scope,
  readOnly
}) => ({
  id: 'transportDetails',
  title: copy.cards.transportDetails,
  ...editableActions({
    readOnly,
    actions: changeAction(
      { journeyId, changeLinkTrail },
      transportersPage.slug,
      copy.hidden.cards.transportDetails
    )
  }),
  rows: [
    ...transporterRows(activeTransporter(answers, scope)),
    row(copy.rows.type, answers.transporterType)
  ]
})
