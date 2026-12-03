import { describe } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { copy } from './copy.en.js'
import { copy as cy } from './copy.cy.js'

describe('germinal amend copy module', () => {
  itHoldsCopyAtEveryLeaf(copy, cy)
})
