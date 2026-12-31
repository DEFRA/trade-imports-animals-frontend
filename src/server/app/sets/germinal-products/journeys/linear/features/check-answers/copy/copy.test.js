import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { copy } from './copy.en.js'
import { copy as copyCy } from './copy.cy.js'

describe('#copy', () => {
  itHoldsCopyAtEveryLeaf(copy, copyCy)

  it('Should name the row action Edit details in English and Welsh', () => {
    expect(copy.editDetails).toBe('Edit details')
    expect(copyCy.editDetails).toBe('Golygu manylion')
  })
})
