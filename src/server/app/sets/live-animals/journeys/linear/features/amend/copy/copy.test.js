import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { copy } from './copy.en.js'
import { copy as cy } from './copy.cy.js'

describe('amend copy module', () => {
  itHoldsCopyAtEveryLeaf(copy, cy)

  it('Should ask for confirmation to change the notification with a yes button and a go back link', () => {
    expect(copy.title).toBe('Amend notification')
    expect(copy.confirmButton).toBe('Yes, continue')
    expect(copy.goBackLink).toBe('No, go back')
  })
})
