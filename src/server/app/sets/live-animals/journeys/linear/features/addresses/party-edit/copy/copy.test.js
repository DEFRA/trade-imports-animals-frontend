import { describe, expect, it } from 'vitest'

import { copy } from './copy.en.js'
import { copy as copyCy } from './copy.cy.js'

describe('edit address details copy', () => {
  it.each([
    {
      language: 'English',
      bundle: copy,
      expected: {
        required: 'Enter a phone number',
        maxLength: 'Phone number must be 20 characters or fewer',
        format:
          'Enter a phone number, like 01632 960 001, 07700 900 982 or +44 808 157 0192'
      }
    },
    {
      language: 'Welsh',
      bundle: copyCy,
      expected: {
        required: 'Rhowch rif ffôn',
        maxLength: 'Rhaid i’r rhif ffôn fod yn 20 nod neu lai',
        format:
          'Rhowch rif ffôn, fel 01632 960 001, 07700 900 982 neu +44 808 157 0192'
      }
    }
  ])(
    'Should word the phone number errors exactly in $language',
    ({ bundle, expected }) => {
      const { required, maxLength, format } = bundle.errors.phone
      expect({ required, maxLength: maxLength(20), format }).toEqual(expected)
    }
  )
})
