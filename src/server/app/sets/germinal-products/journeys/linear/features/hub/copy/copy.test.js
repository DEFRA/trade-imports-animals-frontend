import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { copy } from './copy.en.js'
import { copy as copyCy } from './copy.cy.js'

describe('#copy', () => {
  itHoldsCopyAtEveryLeaf(copy, copyCy)

  it('Should head the task list and name the one section the set has', () => {
    expect(copy.taskListHeading).toBe('Notification task list')
    expect(Object.values(copy.groups)).toEqual(['1. About the consignment'])
  })
})
