import { describe, expect, it } from 'vitest'
import { exactTotalOf } from './count-total.js'

describe('exactTotalOf', () => {
  it('Should sum counts whose total passes the largest safe integer to the exact digits', () => {
    expect(exactTotalOf(['9007199254740993', '9007199254740993'])).toBe(
      '18014398509481986'
    )
  })

  it('Should return one count of the largest long as the same digits', () => {
    expect(exactTotalOf(['9223372036854775807'])).toBe('9223372036854775807')
  })

  it('Should sum the answered counts and read a count that is not a number as no contribution', () => {
    expect(exactTotalOf(['3', '4'])).toBe('7')
    expect(exactTotalOf(['3', 'many'])).toBe('3')
  })

  it('Should sum counts saved as numbers with counts typed as text', () => {
    expect(exactTotalOf([3, ' 4 '])).toBe('7')
  })

  it('Should ignore blank counts and counts that are not whole numbers', () => {
    expect(exactTotalOf(['5', '', undefined, 'abc', '2.5', '-1'])).toBe('5')
  })

  it('Should return nothing when no count is a whole number', () => {
    expect(exactTotalOf(['', undefined, 'abc'])).toBeUndefined()
    expect(exactTotalOf([])).toBeUndefined()
  })
})
