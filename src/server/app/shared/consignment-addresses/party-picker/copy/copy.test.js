import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../engine/copy-test-support.js'
import { copy as liveSectionCaptionsEn } from '../../../../sets/live-animals/journeys/linear/flow/section-captions/copy/copy.en.js'
import { copy as liveSectionCaptionsCy } from '../../../../sets/live-animals/journeys/linear/flow/section-captions/copy/copy.cy.js'
import { copy as germinalSectionCaptionsEn } from '../../../../sets/germinal-products/journeys/linear/flow/section-captions/copy/copy.en.js'
import { copy as germinalSectionCaptionsCy } from '../../../../sets/germinal-products/journeys/linear/flow/section-captions/copy/copy.cy.js'
import { copy } from './copy.en.js'
import { copy as copyCy } from './copy.cy.js'

describe('#copy', () => {
  itHoldsCopyAtEveryLeaf(copy, copyCy, ['sample', 'sample'])

  it('Should word the results heading and interpolate the results count', () => {
    expect(copy.resultsHeading).toBe('Select an address')
    expect(copy.resultsCount(5, 40)).toBe('Showing 5 out of 40 results')
  })

  it('Should word the Welsh results heading and count', () => {
    expect(copyCy.resultsHeading).toBe('Dewiswch gyfeiriad')
    expect(copyCy.resultsCount(5, 40)).toBe('Yn dangos 5 allan o 40 canlyniad')
  })

  it('Should name the chosen address above the results, in both languages', () => {
    expect(copy.selectedAddress('Astra Rosales')).toBe(
      'Selected address: Astra Rosales'
    )
    expect(copyCy.selectedAddress('Astra Rosales')).toBe(
      'Cyfeiriad a ddewiswyd: Astra Rosales'
    )
  })

  it('Should word the paging links rather than leave them in English', () => {
    expect(copy.pagination).toEqual({ previous: 'Previous', next: 'Next' })
    expect(copyCy.pagination).toEqual({
      previous: 'Blaenorol',
      next: 'Nesaf'
    })
  })

  it("Should word each picker row's link to the address book 'View' in English and 'Gweld' in Welsh", () => {
    expect(copy.view).toBe('View')
    expect(copyCy.view).toBe('Gweld')
  })

  it.each([
    ['live animals en', copy, liveSectionCaptionsEn],
    ['live animals cy', copyCy, liveSectionCaptionsCy],
    ['germinal products en', copy, germinalSectionCaptionsEn],
    ['germinal products cy', copyCy, germinalSectionCaptionsCy]
  ])(
    'Should caption the pickers with the %s section name their overview carries',
    (_set, pickerCopy, sectionCaptions) => {
      expect(pickerCopy.caption).toBe(sectionCaptions.sections.addresses)
    }
  )
})
