import { describe, expect, it } from 'vitest'

import { hasAnimalCount, totalAnimalCount } from './lines.js'

const lineWithCount = (numberOfAnimalsQuantity) => ({
  entry: { numberOfAnimalsQuantity }
})

describe('#hasAnimalCount', () => {
  it.each([undefined, null, '', '  '])(
    'Should not count a line whose animal count is %j',
    (numberOfAnimalsQuantity) => {
      expect(hasAnimalCount({ entry: { numberOfAnimalsQuantity } })).toBe(false)
    }
  )

  it.each(['0', '3', 3])(
    'Should count a line whose animal count is %j',
    (numberOfAnimalsQuantity) => {
      expect(hasAnimalCount({ entry: { numberOfAnimalsQuantity } })).toBe(true)
    }
  )
})

describe('#totalAnimalCount', () => {
  it('Should sum the counts of every line carrying an answered count', () => {
    expect(totalAnimalCount([lineWithCount('3'), lineWithCount('4')])).toBe(7)
  })

  it('Should give nothing when no line carries an answered count', () => {
    expect(
      totalAnimalCount([lineWithCount(''), lineWithCount(null)])
    ).toBeUndefined()
  })

  it('Should read an answered count that is not a number as no contribution', () => {
    expect(totalAnimalCount([lineWithCount('3'), lineWithCount('many')])).toBe(
      3
    )
  })
})
