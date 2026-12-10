import { describe, expect, it } from 'vitest'

import { dayMonthYearText } from './date-text.js'

describe('#dayMonthYearText', () => {
  it('Should read a blank date as null rather than "Not applicable"', () => {
    expect(dayMonthYearText(undefined)).toBeNull()
  })

  it('Should join a date as day/month/year', () => {
    expect(dayMonthYearText({ day: '27', month: '3', year: '2026' })).toBe(
      '27/3/2026'
    )
  })
})
