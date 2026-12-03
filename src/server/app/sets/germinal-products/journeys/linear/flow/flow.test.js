import { describe, expect, it } from 'vitest'

import { allFlowPages } from './flow.js'

describe('germinal journey flow', () => {
  it('Should hold the dashboard, origin, commodities, import reason, Commodity details, Identification details, addresses, review, declaration and confirmation pages and no page asking a total gross weight for the whole consignment', () => {
    expect(allFlowPages.map(({ id }) => id)).toEqual([
      'dashboard',
      'origin',
      'commodities',
      'import-reason',
      'consignmentDetails',
      'identification',
      'addresses',
      'notification-view',
      'declaration',
      'confirmation'
    ])
  })
})
