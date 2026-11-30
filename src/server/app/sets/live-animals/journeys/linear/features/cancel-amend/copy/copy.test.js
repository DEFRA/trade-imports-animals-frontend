import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { copy } from './copy.en.js'
import { copy as cy } from './copy.cy.js'

describe('cancel-amend copy module', () => {
  itHoldsCopyAtEveryLeaf(copy, cy)

  it('Should carry the spec strings verbatim', () => {
    expect(copy).toEqual({
      title: 'Are you sure you want to cancel this amendment?',
      confirmButton: 'Yes, cancel amendment',
      goBackLink: 'Go back'
    })
  })

  it('Should carry the machine-draft Welsh for the same leaves', () => {
    expect(cy).toEqual({
      title: 'Ydych chi’n siŵr eich bod am ganslo’r diwygiad hwn?',
      confirmButton: 'Iawn, canslo’r diwygiad',
      goBackLink: 'Mynd yn ôl'
    })
  })
})
