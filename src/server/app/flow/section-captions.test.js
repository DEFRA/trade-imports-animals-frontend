import { describe, expect, it } from 'vitest'

import { buildSectionCaptionLookup } from './section-captions.js'

const captionSections = [
  { id: 'start', pages: [{ id: 'list' }] },
  { id: 'about', pages: [{ id: 'origin' }, { id: 'import-reason' }] }
]
const captionCopy = { sections: { start: 'Dashboard', about: 'About it' } }

describe('#buildSectionCaptionLookup', () => {
  const captionOf = buildSectionCaptionLookup(captionSections, captionCopy)

  it('Should name the section each page belongs to', () => {
    expect(captionOf('list')).toBe('Dashboard')
    expect(captionOf('origin')).toBe('About it')
    expect(captionOf('import-reason')).toBe('About it')
  })

  it('Should give no caption to a page no section lists', () => {
    expect(captionOf('amend')).toBeUndefined()
    expect(captionOf()).toBeUndefined()
  })
})
