import { appliesForGateValue } from '../../../bridge/applicability.js'
import { integerInRange } from '../../../lib/validate/index.js'

export const BACKEND_QUANTITY_MAX = 2147483647

export const numberOfPackagesQuestion = ({ label, hint, messages }) => ({
  name: 'numberOfPackages',
  appliesTo: (entry) =>
    appliesForGateValue('numberOfPackages', entry.commodityCode),
  check: (field) =>
    integerInRange(field, {
      min: 1,
      max: BACKEND_QUANTITY_MAX,
      messages
    }),
  view: {
    label,
    ...(hint === undefined ? {} : { hint }),
    inputmode: 'numeric'
  }
})
