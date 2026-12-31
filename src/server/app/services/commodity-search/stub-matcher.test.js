import { describe, expect, it } from 'vitest'

import { matchesCodePrefix, matchesWordPrefixes } from './stub-matcher.js'

const BOS_TAURUS = 'Bos taurus'

describe('#matchesWordPrefixes', () => {
  it('Should match any word of the text on its opening characters', () => {
    expect(matchesWordPrefixes(BOS_TAURUS, 'tau')).toBe(true)
    expect(matchesWordPrefixes(BOS_TAURUS, 'bos')).toBe(true)
    expect(matchesWordPrefixes(BOS_TAURUS, 'aurus')).toBe(false)
  })

  it('Should ignore case and punctuation', () => {
    expect(matchesWordPrefixes('Bos sp.', 'SP')).toBe(true)
    expect(matchesWordPrefixes('Bos sp.', 'bos,sp')).toBe(true)
    expect(matchesWordPrefixes(BOS_TAURUS, 'Bos-tau')).toBe(true)
  })

  it('Should match several words only where they run in order', () => {
    expect(matchesWordPrefixes('Mustela putorius furo', 'putorius fur')).toBe(
      true
    )
    expect(matchesWordPrefixes('Mustela putorius furo', 'furo putorius')).toBe(
      false
    )
  })

  it('Should match nothing on an empty term or text', () => {
    expect(matchesWordPrefixes(BOS_TAURUS, '   ')).toBe(false)
    expect(matchesWordPrefixes(null, 'bos')).toBe(false)
  })
})

describe('#matchesCodePrefix', () => {
  it('Should match a code on its leading digits', () => {
    expect(matchesCodePrefix('01061900', '0106')).toBe(true)
    expect(matchesCodePrefix('01061900', '1900')).toBe(false)
  })
})
