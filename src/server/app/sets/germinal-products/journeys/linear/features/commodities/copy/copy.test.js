import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { copy } from './copy.en.js'
import { copy as copyCy } from './copy.cy.js'

describe('germinal commodities #copy', () => {
  itHoldsCopyAtEveryLeaf(copy, copyCy)

  it('Should word the inset and search hint in English', () => {
    expect(copy.search.title).toBe('What are you importing?')
    expect(copy.search.inset).toBe(
      'You must submit a separate notification for every single health certificate. You must also submit a notification for goods that do not need an health certificate.'
    )
    expect(copy.search.searchHint).toBe(
      'You can search for semen, ova or embryos, or by common name (for example, cattle), Latin name (Bos taurus) or commodity code (05119985).'
    )
  })
})
