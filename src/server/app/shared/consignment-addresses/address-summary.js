import { addressParts } from './party-picker/view-model/address-lines.js'

export const addressSummary = (address = {}) =>
  [...addressParts(address), address.country].filter(Boolean).join(', ')
