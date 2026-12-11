import { SET_ID } from '../../../../../set.js'
import { describe, expect, it } from 'vitest'

import {
  driveHandler,
  useStubbedJourney
} from '../../../../../../../engine/test-support.js'
import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { dispatchPages } from '../../index.js'

import * as addresses from '../controller.js'
import { PARTIES } from '../parties.js'
import { copy } from './copy.en.js'
import { copy as copyCy } from './copy.cy.js'

describe('#copy', () => {
  itHoldsCopyAtEveryLeaf(copy, copyCy, ['sample', 'sample'])

  it('Should keep the page heading "Consignment addresses"', () => {
    expect(copy.page.title).toBe('Consignment addresses')
  })

  it('Should word the CPH section, its hint and its add link in lower case with "number" after the abbreviation', () => {
    expect(copy.page.cph.title).toBe('County parish holding (CPH) number')
    expect(copy.page.cph.hint).toBe(
      'The county parish holding (CPH) number identifies the holding where the animals will be kept.'
    )
    expect(copy.page.cph.add).toBe('Add a CPH number')
  })

  it('Should introduce the page and warn about false addresses without a closing full stop', () => {
    expect(copy.page.intro).toBe(
      'Add all the addresses that are involved in the consignment.'
    )
    expect(copy.page.warning).toBe(
      'Providing a false address is an act of fraud'
    )
    expect(copyCy.page.warning).toBe(
      'Mae darparu cyfeiriad ffug yn weithred o dwyll'
    )
  })

  it('Should explain a permanent address and offer to add one', () => {
    expect(copy.page.permanentAddress.title).toBe('Permanent address')
    expect(copy.page.permanentAddress.leadIn).toBe(
      'A permanent address is where an animal:'
    )
    expect(copy.page.permanentAddress.bullets).toEqual([
      'will permanently reside',
      'can be checked by the Animal and Plant Health Agency (APHA)'
    ])
    expect(copy.page.permanentAddress.add).toBe('Add a permanent address')
    expect(copyCy.page.permanentAddress.title).toBe('Cyfeiriad parhaol')
  })

  it('Should word the same-as control for place of origin and for consignee, in English and in Welsh', () => {
    expect(copy.page.sameAs.placeOfOrigin).toBe('Same as place of origin')
    expect(copy.page.sameAs.consignee).toBe('Same as consignee')
    expect(copyCy.page.sameAs.placeOfOrigin).toBe('Yr un fath â man tarddiad')
    expect(copyCy.page.sameAs.consignee).toBe('Yr un fath â’r derbynnydd')
  })

  it('Should interpolate the number of animals into the count line, in English and in Welsh', () => {
    expect(copy.page.permanentAddress.addedForAnimals(2)).toBe(
      'Permanent addresses added for 2 animals'
    )
    expect(copyCy.page.permanentAddress.addedForAnimals(2)).toBe(
      'Cyfeiriadau parhaol wedi’u hychwanegu ar gyfer 2 anifail'
    )
  })

  it('Should call the consignor Consignor in English and Anfonwr in Welsh', () => {
    expect(copy.parties.consignor.title).toBe('Consignor')
    expect(copyCy.parties.consignor.title).toBe('Anfonwr')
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
})

describe('GET consignment addresses — copy reaches the view', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should supply the page copy namespace and the shared chrome copy', async () => {
    const get = addresses.routes.find((route) => route.method === 'GET').handler
    const result = await driveHandler(get)
    expect(result.view.context.copy).toBe(copy.page)
    expect(result.view.context.pageTitle).toBe(copy.page.title)
    expect(result.view.context.sharedCopy.saveActions.saveAndContinue).toBe(
      'Save and continue'
    )
    expect(result.view.context.sections.at(0).addLink.text).toBe(
      copy.parties.placeOfOrigin.add
    )
  })
})
