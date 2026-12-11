import { describe, expect, it } from 'vitest'

import { toArray } from './to-array.js'

describe('#toArray', () => {
  it('Should read a blank value as an empty array', () => {
    expect(toArray(undefined)).toEqual([])
  })

  it('Should wrap a single value and flatten one that is already a list', () => {
    expect(toArray('GB')).toEqual(['GB'])
    expect(toArray(['GB', 'FR'])).toEqual(['GB', 'FR'])
  })
})
