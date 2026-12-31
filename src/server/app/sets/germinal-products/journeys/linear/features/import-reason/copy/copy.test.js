import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { copy } from './copy.en.js'
import { copy as copyCy } from './copy.cy.js'

describe('germinal import reason #copy', () => {
  itHoldsCopyAtEveryLeaf(copy, copyCy)

  it('Should title the page and keep its legend in English and Welsh', () => {
    expect(copy.title).toBe('Main import reason')
    expect(copy.legend).toBe(
      'What is the main reason for importing the animals?'
    )
    expect(copyCy.title).not.toBe(copy.title)
    expect(copyCy.legend).not.toBe(copy.legend)
  })

  it('Should hint the two reasons for consignments', () => {
    expect(copy.reasonHints).toEqual({
      internalMarket:
        'For consignments intended for sale or use in Great Britain (England, Scotland or Wales).',
      transit:
        'For consignments moving through Great Britain for direct travel to a third country, that will enter Great Britain at one port or airport and leave from a different one within England, Scotland or Wales.'
    })
  })

  it('Should hint the four purposes, in the order the page offers them', () => {
    expect(Object.keys(copy.purpose.hints)).toEqual([
      'transfer-of-ownership-sale-gift',
      'breeding',
      'research',
      'production'
    ])
    expect(copy.purpose.hints).toEqual({
      'transfer-of-ownership-sale-gift':
        'Any movement of a consignment that has as its aim the sale of or the transfer of ownership of the consignment from one person or entity to another.',
      breeding:
        'Consignments for reproduction. This includes animals and germinal products intended to contribute to the genetic pool of a breeding program, improve livestock quality, or produce offspring.',
      research:
        'Animals and germinal products for use in scientific or medical research.',
      production:
        'Animals and germinal products that are farmed for the production of meat, milk, eggs, wool or any other animal product or by-product.'
    })
  })

  it('Should word the five refusals the page shows', () => {
    expect(copy.errors).toEqual({
      purposeRequired: 'Select a purpose in the internal market',
      countryRequired: 'Select a destination country',
      countryNoLongerAvailable:
        'The saved destination country is no longer available. Select a country from the list.',
      portRequired: 'Select a port of exit',
      portNoLongerAvailable:
        'The saved port of exit is no longer available. Select a port from the list.'
    })
  })
})
