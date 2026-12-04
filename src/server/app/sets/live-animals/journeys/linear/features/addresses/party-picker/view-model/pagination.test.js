import { describe, expect, it } from 'vitest'

import { ADDRESSES_A_PAGE } from './pagination.js'

describe('#ADDRESSES_A_PAGE', () => {
  it('Should hold eight addresses on a page', () => {
    expect(ADDRESSES_A_PAGE).toBe(8)
  })
})
