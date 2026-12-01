import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { copy as liveCopy } from '../../../../../../live-animals/journeys/linear/features/addresses/copy/copy.en.js'
import { copy as liveCopyCy } from '../../../../../../live-animals/journeys/linear/features/addresses/copy/copy.cy.js'
import { itNamesEachPartyInItsAddLinkAndFeedsItFromItsCopy } from '../../../../../../../shared/consignment-addresses/test-support.js'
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

  it('Should word the consignor, consignee and importer hints as the live animals page does', () => {
    for (const partyId of ['consignor', 'consignee', 'importer']) {
      expect(copy.parties[partyId].hint).toBe(liveCopy.parties[partyId].hint)
    }
  })

  it('Should word the Welsh place of origin and place of destination hints apart from the live animals ones', () => {
    expect(copyCy.parties.placeOfOrigin.hint).not.toBe(
      liveCopyCy.parties.placeOfOrigin.hint
    )
    expect(copyCy.parties.placeOfDestination.hint).not.toBe(
      liveCopyCy.parties.placeOfDestination.hint
    )
  })

  itNamesEachPartyInItsAddLinkAndFeedsItFromItsCopy({ parties: PARTIES, copy })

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
