import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { copy as en } from './copy.en.js'
import { copy as cy } from './copy.cy.js'

describe('germinal section-caption copy', () => {
  itHoldsCopyAtEveryLeaf(en, cy)

  it('Should name the dashboard, about the consignment, description of the goods and addresses sections', () => {
    expect(en.sections.dashboard).toBe('Dashboard')
    expect(en.sections.aboutTheConsignment).toBe('About the consignment')
    expect(en.sections.descriptionOfTheGoods).toBe('Description of the goods')
    expect(en.sections.addresses).toBe('Addresses')
  })
})
