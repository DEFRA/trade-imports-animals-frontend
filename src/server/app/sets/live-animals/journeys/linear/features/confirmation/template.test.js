import { describe, expect, it } from 'vitest'

import { trimmedTextOf } from '../../../../../../../common/test-helpers/document-of.js'
import {
  elementsUnderHeading,
  headingsOf,
  outstandingItemsOf,
  renderConfirmation
} from '../../../../../../shared/confirmation-page/test-support.js'
import { copy } from './copy/copy.en.js'

const render = (outstandingItems) =>
  renderConfirmation({ copy, outstandingItems })

describe('live animals confirmation template', () => {
  it('Should follow the panel with its own outstanding heading when something is outstanding', () => {
    const afterPanel = render([copy.outstanding.documents]).querySelector(
      '.govuk-panel'
    ).nextElementSibling

    expect(trimmedTextOf(afterPanel)).toBe(copy.outstanding.heading)
  })

  it('Should list the outstanding documents item under its own intro', () => {
    const document = render([copy.outstanding.documents])

    expect(headingsOf(document)).toEqual([
      copy.outstanding.heading,
      copy.transporting.heading,
      copy.viewOrAmend.heading,
      copy.help.heading
    ])
    expect(elementsUnderHeading(document, copy.outstanding.heading)).toEqual([
      ['P', copy.outstanding.intro],
      ['UL', [copy.outstanding.documents]]
    ])
    expect(outstandingItemsOf(document)).toEqual([copy.outstanding.documents])
  })

  it('Should show its own three transport paragraphs then its two bullets', () => {
    expect(elementsUnderHeading(render([]), copy.transporting.heading)).toEqual(
      [
        ...copy.transporting.paragraphs.map((text) => ['P', text]),
        ['UL', copy.transporting.bullets]
      ]
    )
  })
})
