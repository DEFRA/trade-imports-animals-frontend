import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { copy } from './copy.en.js'
import { copy as copyCy } from './copy.cy.js'

describe('germinal origin #copy', () => {
  itHoldsCopyAtEveryLeaf(copy, copyCy)

  it('Should title the page and name its four questions in English and Welsh', () => {
    expect(copy.title).toBe('Origin of the import')
    expect(copyCy.title).not.toBe(copy.title)
    expect(Object.keys(copy)).toEqual([
      'title',
      'country',
      'regionRequirement',
      'regionCode',
      'internalReference',
      'errors'
    ])
  })
})
