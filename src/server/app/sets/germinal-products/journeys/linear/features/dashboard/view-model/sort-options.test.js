import { sharedCopy } from '../../../../../../../shared/kit.js'
import { sortOptions } from './sort-options.js'

describe('sortOptions', () => {
  it.each([
    ['arrivalDate,desc', sharedCopy.notificationSort.arrivalNewest],
    ['arrivalDate,asc', sharedCopy.notificationSort.arrivalOldest],
    ['createdAt,desc', sharedCopy.notificationSort.createdNewest],
    ['createdAt,asc', sharedCopy.notificationSort.createdOldest]
  ])('Should label the sort %s with its own copy', (value, text) => {
    expect(sortOptions()).toContainEqual({ value, text })
  })

  it('Should offer exactly the four sorts', () => {
    expect(sortOptions()).toHaveLength(4)
  })
})
