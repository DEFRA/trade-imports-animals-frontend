import { describe, expect, it } from 'vitest'

import {
  ADDRESSES_A_PAGE,
  addressesOnPage,
  pageCountOf,
  servedPageOf
} from './pagination.js'

const addresses = (count) =>
  Array.from({ length: count }, (_, index) => ({ id: `address-${index + 1}` }))

describe('#ADDRESSES_A_PAGE', () => {
  it('Should hold eight addresses on a page', () => {
    expect(ADDRESSES_A_PAGE).toBe(8)
  })
})

describe('#pageCountOf', () => {
  it('Should fit eight addresses on one page and need a second for the ninth', () => {
    expect(pageCountOf(8)).toBe(1)
    expect(pageCountOf(9)).toBe(2)
  })
})

describe('#servedPageOf', () => {
  it('Should serve the last page when the addresses stop short of the page asked for', () => {
    expect(servedPageOf(9, 9)).toBe(2)
  })
})

describe('#addressesOnPage', () => {
  it('Should hold the first eight addresses on the first page and the rest on the second', () => {
    expect(addressesOnPage(addresses(9), 1)).toHaveLength(8)
    expect(addressesOnPage(addresses(9), 2).map((record) => record.id)).toEqual(
      ['address-9']
    )
  })
})
