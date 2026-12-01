import { commodityNameFor } from '../../services/persistence/records/notification-mapper/commodity-reference.js'

export const commodityLabelOf = (commodityCode, name) =>
  name ? `${name} (${commodityCode})` : commodityCode

export const commodityLabel = (commodityCode) =>
  commodityLabelOf(commodityCode, commodityNameFor(commodityCode))
