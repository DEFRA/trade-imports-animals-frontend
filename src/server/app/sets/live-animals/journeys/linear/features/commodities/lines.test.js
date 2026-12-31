import { describe, expect, it } from 'vitest'

import { hasAnimalCount, totalOfAnsweredCounts } from './lines.js'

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

describe.each(['numberOfAnimalsQuantity', 'numberOfPackages'])(
  '#totalOfAnsweredCounts — %s',
  (field) => {
    const linesHolding = (...counts) =>
      counts.map((count) => ({ entry: { [field]: count } }))

    it('Should sum the answered counts into a plain number', () => {
      expect(
        totalOfAnsweredCounts(linesHolding('2147483640', 7, ''), field)
      ).toBe(2147483647)
    })

    it('Should read an answered count that is not a number as no contribution', () => {
      expect(totalOfAnsweredCounts(linesHolding('3', 'many'), field)).toBe(3)
    })

    it('Should give nothing when no line carries an answered count', () => {
      expect(
        totalOfAnsweredCounts(linesHolding('', null), field)
      ).toBeUndefined()
    })
  }
)
