import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { copy } from './copy.en.js'
import { copy as copyCy } from './copy.cy.js'

describe('germinal commodities #copy', () => {
  itHoldsCopyAtEveryLeaf(copy, copyCy)

  it('Should word the inset and search hint in English', () => {
    expect(copy.search.title).toBe('What are you importing?')
    expect(copy.search.inset).toBe(
      'You must submit a separate notification for every single health certificate. You must also submit a notification for goods that do not need an health certificate.'
    )
    expect(copy.search.searchHint).toBe(
      'You can search for semen, ova or embryos, or by common name (for example, cattle), Latin name (Bos taurus) or commodity code (05119985).'
    )
  })

  it('Should word the Commodity details questions in English', () => {
    const details = copy.consignmentDetails
    expect(details.title).toBe('Commodity details')
    expect(details.addAnother).toBe('Add another commodity')
    expect(details.quantity.label).toBe('Quantity (unit/pieces)')
    expect(details.packages.label).toBe('Number of packages')
    expect(details.totalGrossWeight).toEqual({
      label: 'Total gross weight',
      suffix: 'kg'
    })
    expect(details.temperature).toEqual({
      legend: 'Temperature',
      hint: 'How the products will be stored.',
      options: { ambient: 'Ambient', chilled: 'Chilled', frozen: 'Frozen' }
    })
  })

  it('Should word the Commodity details errors in English', () => {
    expect(copy.consignmentDetails.errors).toEqual({
      quantityRequired: 'Enter the quantity',
      quantityWholeNumber: 'Enter a whole number greater than 0',
      quantityAboveMax: 'Quantity must be 1,000 or less',
      packagesWholeNumber:
        'Number of packages must be a whole number greater than 0',
      packagesAboveMax: 'Number of packages must be 2,147,483,647 or fewer',
      totalGrossWeightInvalid: 'Enter a number greater than 0',
      totalGrossWeightAboveMax: 'Total gross weight must be 1,000kg or less',
      totalGrossWeightDecimalPlaces:
        'Total gross weight must have 2 decimal places or fewer'
    })
  })
})
