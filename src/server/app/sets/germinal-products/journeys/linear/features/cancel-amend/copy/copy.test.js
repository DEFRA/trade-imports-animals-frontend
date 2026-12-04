import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { copy } from './copy.en.js'
import { copy as cy } from './copy.cy.js'

describe('germinal cancel-amend copy module', () => {
  itHoldsCopyAtEveryLeaf(copy, cy)

  it('Should ask for confirmation to cancel the amendment with a yes button and a go back link', () => {
    expect(copy.title).toBe('Are you sure you want to cancel this amendment?')
    expect(copy.confirmButton).toBe('Yes, cancel amendment')
    expect(copy.goBackLink).toBe('Go back')
  })
})
