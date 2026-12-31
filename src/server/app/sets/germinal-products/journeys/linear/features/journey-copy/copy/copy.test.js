import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { copy as en } from './copy.en.js'
import { copy as cy } from './copy.cy.js'

describe('journey copy module', () => {
  itHoldsCopyAtEveryLeaf(en, cy, ['sample'])
})

describe('not-applicable copy', () => {
  it('Should carry the Not applicable label in English and Welsh', () => {
    expect(en.notApplicable).toBe('Not applicable')
    expect(cy.notApplicable).toBe('Amherthnasol')
  })
})
