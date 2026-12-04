import { describe, expect, it } from 'vitest'

import {
  itHoldsCopyAtEveryLeaf,
  sampleText
} from '../../../../../../../../engine/copy-test-support.js'
import { leaves } from '../../../../../../../../shared/copy-leaves.js'
import { copy as sectionCaptionsEn } from '../../../../flow/section-captions/copy/copy.en.js'
import { copy as sectionCaptionsCy } from '../../../../flow/section-captions/copy/copy.cy.js'
import { copy as addressesEn } from '../../copy/copy.en.js'
import { copy as addressesCy } from '../../copy/copy.cy.js'
import { copy } from './copy.en.js'
import { copy as copyCy } from './copy.cy.js'

const SAMPLE_ARGUMENTS = ['sample', 'sample']

const textAtEveryLeaf = (bundle) =>
  new Map(
    leaves(bundle).map(({ path, value }) => [
      path,
      sampleText(value, SAMPLE_ARGUMENTS)
    ])
  )

describe('#copy', () => {
  itHoldsCopyAtEveryLeaf(copy, copyCy, SAMPLE_ARGUMENTS)

  it.each([
    ['picker', copy, copyCy],
    ['party', addressesEn.parties, addressesCy.parties]
  ])(
    'Should word every %s string in Welsh differently from its English',
    (_bundle, english, welsh) => {
      const englishText = textAtEveryLeaf(english)
      const welshText = textAtEveryLeaf(welsh)

      expect([...welshText.keys()]).toEqual([...englishText.keys()])
      for (const [leafPath, text] of englishText) {
        expect(welshText.get(leafPath), leafPath).not.toBe(text)
      }
    }
  )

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
    ['en', copy, sectionCaptionsEn],
    ['cy', copyCy, sectionCaptionsCy]
  ])(
    'Should caption the pickers with the %s section name their overview carries',
    (_language, pickerCopy, sectionCaptions) => {
      expect(pickerCopy.caption).toBe(sectionCaptions.sections.addresses)
    }
  )
})
