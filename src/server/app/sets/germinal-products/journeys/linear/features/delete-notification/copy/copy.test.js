import { describe, it } from 'vitest'

import { expectEveryLeafToBeCopy } from '../../../../../../../engine/copy-test-support.js'
import { copy } from './copy.en.js'
import { copy as cy } from './copy.cy.js'

describe('germinal delete-notification copy module', () => {
  it.each([
    ['en', copy],
    ['cy', cy]
  ])(
    'Should hold a non-empty string or copy function at every %s leaf',
    (locale, bundle) => expectEveryLeafToBeCopy(locale, bundle)
  )
})
