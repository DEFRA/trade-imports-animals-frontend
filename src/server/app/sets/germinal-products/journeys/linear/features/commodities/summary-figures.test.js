import { describe, expect, it } from 'vitest'

import { totalOfLineField } from './summary-figures.js'

const lineOf = (entry) => ({ entry })

describe('#totalOfLineField', () => {
  it('Should add the whole quantities of the lines exactly', () => {
    expect(
      totalOfLineField(
        [lineOf({ quantity: '12' }), lineOf({ quantity: 8 })],
        'quantity'
      )
    ).toBe('20')
  })

  it('Should total the number of packages apart from the quantity', () => {
    expect(
      totalOfLineField(
        [
          lineOf({ quantity: '12', numberOfPackages: '3' }),
          lineOf({ quantity: '8', numberOfPackages: '2' })
        ],
        'numberOfPackages'
      )
    ).toBe('5')
  })

  it('Should give nothing when no line has a whole count', () => {
    expect(
      totalOfLineField(
        [lineOf({ quantity: '' }), lineOf({ quantity: 'many' })],
        'quantity'
      )
    ).toBeUndefined()
  })
})
