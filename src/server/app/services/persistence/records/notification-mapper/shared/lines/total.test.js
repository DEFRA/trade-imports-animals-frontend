import { describe, expect, it } from 'vitest'
import { totalOf } from './total.js'

const linesOfAnimals = (...counts) =>
  counts.map((count) => ({ numberOfAnimalsQuantity: count }))

const totalAnimalsOf = (...counts) =>
  totalOf(linesOfAnimals(...counts), 'numberOfAnimalsQuantity')

describe('totalOf', () => {
  it('Should sum lines whose total passes the largest safe integer to the exact digits', () => {
    expect(totalAnimalsOf('9007199254740993', '9007199254740993')).toBe(
      '18014398509481986'
    )
  })

  it('Should return one line of the largest long as the same digits', () => {
    expect(totalAnimalsOf('9223372036854775807')).toBe('9223372036854775807')
  })

  it('Should sum the answered lines and read a line whose count is not a number as no contribution', () => {
    expect(totalAnimalsOf('3', '4')).toBe('7')
    expect(totalAnimalsOf('3', 'many')).toBe('3')
  })

  it('Should sum lines saved as numbers with lines typed as text', () => {
    expect(totalAnimalsOf(3, ' 4 ')).toBe('7')
  })

  it('Should ignore blank lines and lines whose count is not a whole number', () => {
    expect(totalAnimalsOf('5', '', undefined, 'abc', '2.5', '-1')).toBe('5')
  })

  it('Should sum only the field named', () => {
    const lines = [
      { numberOfAnimalsQuantity: '3', numberOfPackages: '1' },
      { numberOfAnimalsQuantity: '4', numberOfPackages: '2' }
    ]

    expect(totalOf(lines, 'numberOfPackages')).toBe('3')
  })

  it('Should return nothing when no line holds a whole number', () => {
    expect(totalAnimalsOf('', undefined, 'abc')).toBeUndefined()
    expect(totalAnimalsOf()).toBeUndefined()
  })
})
