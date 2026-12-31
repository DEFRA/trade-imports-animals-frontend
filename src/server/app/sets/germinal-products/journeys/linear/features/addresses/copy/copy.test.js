import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { PARTIES } from '../parties.js'
import { copy } from './copy.en.js'
import { copy as copyCy } from './copy.cy.js'

describe('germinal addresses #copy', () => {
  itHoldsCopyAtEveryLeaf(copy, copyCy, ['sample', 'sample'])

  it('Should title the page, introduce it and offer a Remove control', () => {
    expect(copy.page.title).toBe('Consignment addresses')
    expect(copy.page.intro).toBe(
      'Add all the addresses that are involved in the consignment.'
    )
    expect(copy.page.remove).toBe('Remove')
    expect(copyCy.page.remove).toBe('Dileu')
  })

  it('Should word the place of origin and place of destination hints for germinal products', () => {
    expect(copy.parties.placeOfOrigin.hint).toBe(
      'The address where the consignment begins its journey to Great Britain'
    )
    expect(copy.parties.placeOfDestination.hint).toBe(
      'This is where the consignment will be unloaded. If a health certificate is required, it will show this address.'
    )
  })

  it('Should set the consignor, consignee and importer hints to the shared party hint text', () => {
    expect(copy.parties.consignor.hint).toBe(
      'This is the sender of the consignment.'
    )
    expect(copy.parties.consignee.hint).toBe(
      'This is the receiver or buyer of the consignment being shipped or transported.'
    )
    expect(copy.parties.importer.hint).toBe(
      'This is usually the same as the consignee. You can select a different person if needed.'
    )
  })

  it('Should word the Welsh place of origin and place of destination hints in their own words', () => {
    expect(copyCy.parties.placeOfOrigin.hint).toBe(
      'Y cyfeiriad lle mae’r llwyth yn dechrau ei daith i Brydain Fawr'
    )
    expect(copyCy.parties.placeOfDestination.hint).toBe(
      'Dyma lle bydd y llwyth yn cael ei ddadlwytho. Os oes angen tystysgrif iechyd, bydd yn dangos y cyfeiriad hwn.'
    )
  })

  it('Should name each party in its add link', () => {
    expect(PARTIES.map(({ id }) => copy.parties[id].add)).toEqual([
      'Add a place of origin',
      'Add a consignor',
      'Add a consignee',
      'Add an importer',
      'Add a place of destination'
    ])
  })

  it('Should feed each party its title, hint and error from the copy', () => {
    for (const party of PARTIES) {
      expect(party.title).toBe(copy.parties[party.id].title)
      expect(party.hint).toBe(copy.parties[party.id].hint)
      expect(party.error).toBe(copy.parties[party.id].error)
    }
  })

  it('Should hold no county parish holding or permanent address wording', () => {
    expect(Object.keys(copy.page)).toEqual([
      'title',
      'intro',
      'warning',
      'change',
      'editDetails',
      'remove',
      'sameAs'
    ])
  })
})
