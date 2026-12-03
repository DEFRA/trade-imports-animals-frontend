import { describe, expect, it } from 'vitest'

import { allFlowPages } from './flow.js'

const pageIds = allFlowPages.map(({ id }) => id)

describe('germinal journey flow', () => {
  it('Should hold the dashboard, origin, commodities, import reason, Commodity details, Identification details, arrival details, transit countries, transporters, documents, addresses, review, declaration and confirmation pages and no page asking a total gross weight for the whole consignment', () => {
    expect(pageIds).toEqual([
      'dashboard',
      'origin',
      'commodities',
      'import-reason',
      'consignmentDetails',
      'identification',
      'port-of-entry',
      'transit-countries',
      'transporters',
      'accompanying-documents',
      'addresses',
      'notification-view',
      'declaration',
      'confirmation'
    ])
  })

  it('Should open arrival details straight after Identification details', () => {
    expect(pageIds[pageIds.indexOf('identification') + 1]).toBe('port-of-entry')
  })

  it('Should hold no additional details, CPH number or permanent address page', () => {
    expect(pageIds).not.toContain('additional-details')
    expect(pageIds).not.toContain('cph-number')
    expect(pageIds).not.toContain('permanent-address')
  })
})
