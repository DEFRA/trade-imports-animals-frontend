import { copy } from '../copy/copy.en.js'
import { sortOptions } from './sort-options.js'

describe('sortOptions', () => {
  it.each([
    ['arrivalDate,desc', copy.sort.options.arrivalNewest],
    ['arrivalDate,asc', copy.sort.options.arrivalOldest],
    ['createdAt,desc', copy.sort.options.createdNewest],
    ['createdAt,asc', copy.sort.options.createdOldest]
  ])('Should label the sort %s with its own copy', (value, text) => {
    expect(sortOptions()).toContainEqual({ value, text })
  })

  it('Should offer exactly the four sorts', () => {
    expect(sortOptions()).toHaveLength(4)
  })
})
