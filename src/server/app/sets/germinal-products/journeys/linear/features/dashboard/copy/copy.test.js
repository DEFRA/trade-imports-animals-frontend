import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { copy } from './copy.en.js'
import { copy as copyCy } from './copy.cy.js'

describe('germinal list #copy', () => {
  itHoldsCopyAtEveryLeaf(copy, copyCy, ['sample'])

  it('Should name germinal products in the introduction, in English and Welsh', () => {
    expect(copy.body).toContain('germinal products')
    expect(copyCy.body).toContain('germinol')
  })
})
