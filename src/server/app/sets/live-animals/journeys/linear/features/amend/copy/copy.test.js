import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { copy } from './copy.en.js'
import { copy as cy } from './copy.cy.js'

describe('amend copy module', () => {
  itHoldsCopyAtEveryLeaf(copy, cy)

  it('Should carry the spec strings verbatim', () => {
    expect(copy).toEqual({
      title: 'Amend notification',
      question: 'Are you sure you want to change this notification?',
      confirmButton: 'Yes, continue',
      goBackLink: 'No, go back'
    })
  })

  it('Should carry the machine-draft Welsh for the same leaves', () => {
    expect(cy).toEqual({
      title: 'Diwygio hysbysiad',
      question: 'Ydych chi’n siŵr eich bod am newid yr hysbysiad hwn?',
      confirmButton: 'Iawn, parhau',
      goBackLink: 'Na, mynd yn ôl'
    })
  })
})
