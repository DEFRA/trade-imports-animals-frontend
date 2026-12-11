import { copyFor } from '../../../../../../../shared/copy.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'
import { addressSummary } from './address-summary.js'
import { approvalNumberTextOf } from './rows.js'

const copy = copyFor({ en, cy }).transporters

/** The lines the "Selected transporter" summary shows for the transporter a
 * notification holds: its name, its address (empty when the saved address
 * has no text), its approval number line and its type. */
export const selectedTransporterSummary = (
  savedTransporter,
  transporterType
) => ({
  name: savedTransporter.name,
  addressText: addressSummary(savedTransporter.address),
  approvalNumberText: copy.selected.approvalNumber(
    approvalNumberTextOf(savedTransporter)
  ),
  typeText: copy.types[transporterType]
})
