import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { copy } from './copy.en.js'
import { copy as cy } from './copy.cy.js'

describe('germinal amend copy module', () => {
  itHoldsCopyAtEveryLeaf(copy, cy)

  it('Should ask for confirmation to amend with a yes button and a cancel link', () => {
    expect(copy.title).toBe('Amend this notification?')
    expect(copy.confirmButton).toBe('Yes, amend')
    expect(copy.goBackLink).toBe('No, cancel')
  })
})
