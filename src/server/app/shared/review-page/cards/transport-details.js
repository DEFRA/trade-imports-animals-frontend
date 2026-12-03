import { addressParts } from '../../consignment-addresses/party-picker/view-model/address-lines.js'
import { changeAction, editableActions } from '../rows/change-link.js'
import { row } from '../rows/summary-row.js'
import { escapeHtml } from '../../../../../shared/escape-html.js'
import { notApplicableCell } from '../rows/value-text.js'

const activeTransporter = (answers, scope) => {
  if (scope.has('commercialTransporter')) {
    return answers.commercialTransporter
  }
  if (scope.has('privateTransporter')) {
    return answers.privateTransporter
  }
  return null
}

/**
 * The transport details card of a set's review.
 *
 * @param {object} binding
 * @param {object} binding.copy - the set's review copy.
 * @param {object} binding.transportersPage - the page that collects the transporter.
 * @returns {Function} `({ journeyId, changeLinkTrail, answers, scope, readOnly }) =>
 * object`, the card.
 */
export const transportDetailsCardOf = ({ copy, transportersPage }) => {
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

  return ({ journeyId, changeLinkTrail, answers, scope, readOnly }) => ({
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
}
