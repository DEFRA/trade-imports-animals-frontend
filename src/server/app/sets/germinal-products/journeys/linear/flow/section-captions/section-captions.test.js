import { describe, expect, it } from 'vitest'

import { allFlowPages } from '../flow.js'
import { captionSections, sectionCaptionOf } from './index.js'
import { copy as en } from './copy/copy.en.js'

const ABOUT_THE_CONSIGNMENT = 'About the consignment'

const PAGES_WITHOUT_A_CAPTION = [
  'notification-view',
  'declaration',
  'confirmation'
]

describe('#sectionCaptionOf — the section a germinal page names above its heading', () => {
  it('Should caption the list Dashboard, the origin, commodities and import reason pages About the consignment and addresses Addresses', () => {
    expect(sectionCaptionOf('dashboard')).toBe('Dashboard')
    expect(sectionCaptionOf('origin')).toBe(ABOUT_THE_CONSIGNMENT)
    expect(sectionCaptionOf('commodities')).toBe(ABOUT_THE_CONSIGNMENT)
    expect(sectionCaptionOf('import-reason')).toBe(ABOUT_THE_CONSIGNMENT)
    expect(sectionCaptionOf('consignmentDetails')).toBe(
      'Description of the goods'
    )
    expect(sectionCaptionOf('identification')).toBe('Description of the goods')
    expect(sectionCaptionOf('addresses')).toBe('Addresses')
  })

  it('Should leave a page it has never heard of uncaptioned', () => {
    expect(sectionCaptionOf('not-a-page')).toBeUndefined()
    expect(sectionCaptionOf(undefined)).toBeUndefined()
  })

  it('Should caption every flow page except the review, declaration and confirmation pages', () => {
    const uncaptioned = allFlowPages
      .map(({ id }) => id)
      .filter((pageId) => sectionCaptionOf(pageId) === undefined)
    expect(uncaptioned).toEqual(PAGES_WITHOUT_A_CAPTION)
  })

  it('Should back every section with a caption string and leave none unused', () => {
    const sectionIds = captionSections.map((section) => section.id)
    expect(Object.keys(en.sections).toSorted()).toEqual(sectionIds.toSorted())
  })
})
