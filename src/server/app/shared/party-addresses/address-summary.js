import { addressParts } from './address-lines.js'

export const addressSummary = (address = {}) =>
  [...addressParts(address), address.country].filter(Boolean).join(', ')
