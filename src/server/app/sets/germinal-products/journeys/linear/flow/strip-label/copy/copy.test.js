import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { copy as en } from './copy.en.js'
import { copy as cy } from './copy.cy.js'

describe('strip label copy modules', () => {
  itHoldsCopyAtEveryLeaf(en, cy)

  it('Should name the category the status strip shows beside the reference', () => {
    expect(en.label).toBe('Germinal products')
  })
})
