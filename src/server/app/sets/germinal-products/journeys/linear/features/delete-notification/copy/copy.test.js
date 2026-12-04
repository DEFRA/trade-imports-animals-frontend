import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { copy } from './copy.en.js'
import { copy as cy } from './copy.cy.js'

describe('germinal delete-notification copy module', () => {
  itHoldsCopyAtEveryLeaf(copy, cy)

  it('Should warn the deletion cannot be undone with a yes button and a cancel link', () => {
    expect(copy.title).toBe('Delete this notification?')
    expect(copy.warning).toBe('This action cannot be undone.')
    expect(copy.confirmButton).toBe('Yes, delete')
    expect(copy.noLink).toBe('No, cancel')
  })
})
