import { isBlank } from '../../../../../../../lib/answered.js'

const ADDRESS_PARTS = [
  'addressLine1',
  'addressLine2',
  'addressLine3',
  'townOrCity',
  'county',
  'postcode'
]

export const addressSummary = (address = {}) =>
  [
    ...ADDRESS_PARTS.map((part) => address[part]).filter(
      (part) => !isBlank(part)
    ),
    address.country
  ]
    .filter(Boolean)
    .join(', ')
