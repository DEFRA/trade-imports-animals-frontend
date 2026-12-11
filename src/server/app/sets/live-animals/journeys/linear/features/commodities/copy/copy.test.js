import { SET_ID } from '../../../../../set.js'
import { describe, expect, it } from 'vitest'

import {
  driveHandler,
  useStubbedJourney
} from '../../../../../../../engine/test-support.js'
import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { dispatchPages } from '../../index.js'
import {
  classificationCommodityCodes,
  classificationsFor,
  identifiedCommodityCodes
} from '../../../../../services/commodities/index.js'
import { HORSES_CODE } from '../../../../../services/commodities/rules.js'
import { scopedFields } from '../animal-identification/identifier/fields.js'
import { TYPED_TEXT } from '../animal-identification/identifier/kinds.js'
import * as search from '../search/search.controller.js'
import { copy } from './copy.en.js'
import { copy as copyCy } from './copy.cy.js'
import {
  BOS_TAURUS,
  EQUUS_CABALUS,
  OSTRICHES_CODE,
  STRUTHIO
} from '../search/test-support.js'
import { welshResultsAvailable } from '../../../../../../../../../client/common/helpers/welsh-results-available.js'

describe('#copy', () => {
  itHoldsCopyAtEveryLeaf(copy, copyCy, ['sample', 2, 3, 4])

  it('Should point the commodity-code lookup at the Trade Tariff tool', () => {
    expect(copy.search.help.lookupHref).toBe('https://www.gov.uk/trade-tariff')
    expect(copyCy.search.help.lookupHref).toBe(
      'https://www.gov.uk/trade-tariff'
    )
  })

  it('Should name the identification page without the word animal', () => {
    expect(copy.identification.title).toBe('Identification details')
    expect(copyCy.identification.title).toBe('Manylion adnabod')
  })

  it('Should carry a non-empty label in English and Welsh for every field the panel can ask for, and a length error for every typed one', () => {
    const panelFields = (code, speciesLatinName) =>
      scopedFields(code, speciesLatinName)
    const fields = [
      ...identifiedCommodityCodes().flatMap((code) =>
        panelFields(code, code === HORSES_CODE ? EQUUS_CABALUS : undefined)
      ),
      ...panelFields(OSTRICHES_CODE, STRUTHIO)
    ]
    const byId = new Map(fields.map((field) => [field.id, field]))
    expect(byId.size, 'no commodity line asks for any field').toBeGreaterThan(0)

    for (const block of [copy, copyCy]) {
      for (const [id, field] of byId) {
        const { identifierLabels, errors } = block.identification
        expect(identifierLabels[id], `${id} label`).toMatch(/\S/)
        if (field.kind === TYPED_TEXT) {
          expect(errors.identifierMax[id], `${id} length error`).toMatch(/\S/)
        }
      }
    }
  })

  it('Should carry a non-empty label in English and Welsh for every classification value a commodity offers, and the select prompt and refusal beside them', () => {
    const choices = new Set(
      classificationCommodityCodes().flatMap(classificationsFor)
    )
    expect(
      choices.size,
      'no commodity offers a classification'
    ).toBeGreaterThan(0)

    for (const block of [copy, copyCy]) {
      const { classifications, classificationSelectText, errors } =
        block.identification
      for (const choice of choices) {
        expect(classifications[choice], `${choice} label`).toMatch(/\S/)
      }
      expect(classificationSelectText).toMatch(/\S/)
      expect(errors.classificationNotAChoice).toMatch(/\S/)
    }
  })

  it('Should tell the user to submit one notification per ITAHC and one for goods that need none', () => {
    expect(copy.search.inset).toBe(
      'You must submit a separate notification for every single ITAHC. You must also submit a notification for goods that do not need an ITAHC.'
    )
    expect(copyCy.search.inset).toBe(
      'Rhaid i chi gyflwyno hysbysiad ar wahân ar gyfer pob ITAHC unigol. Rhaid i chi hefyd gyflwyno hysbysiad ar gyfer nwyddau nad oes angen ITAHC arnynt.'
    )
  })

  it('Should hint searching by common name, commodity code or Latin name', () => {
    expect(copy.search.searchHint).toBe(
      'You can search by common name (for example, cattle), commodity code (0102), or Latin name (Bos taurus).'
    )
    expect(copyCy.search.searchHint).toBe(
      'Gallwch chwilio yn ôl enw cyffredin (er enghraifft, gwartheg), cod nwyddau (0102), neu enw Lladin (Bos taurus).'
    )
  })

  it('Should interpolate countDrop', () => {
    expect(copy.consignmentDetails.errors.countDrop(3, BOS_TAURUS, 2)).toBe(
      'You have 3 identifier records for Bos taurus but entered 2 animals. Remove identifier records or keep the higher count.'
    )
    expect(
      copy.consignmentDetails.errors.countDrop(1, BOS_TAURUS, 1)
    ).toContain('1 identifier record for')
  })

  it('Should interpolate animalsAboveMax with thousands separators, in English and in Welsh', () => {
    expect(
      copy.consignmentDetails.errors.animalsAboveMax(9223372036854775807n)
    ).toBe('Number of animals must be 9,223,372,036,854,775,807 or fewer')
    expect(
      copyCy.consignmentDetails.errors.animalsAboveMax(9223372036854775807n)
    ).toBe(
      'Rhaid i nifer yr anifeiliaid fod yn 9,223,372,036,854,775,807 neu lai'
    )
  })

  it('Should announce the Welsh result count with the shared Welsh results rule', () => {
    expect(copyCy.search.resultsAvailable).toBe(welshResultsAvailable)
  })

  it('Should interpolate counter', () => {
    expect(copy.identification.counter(BOS_TAURUS, 2, 2)).toBe(
      'Enter details for Bos taurus 2 of 2'
    )
  })

  it('Should interpolate overCount', () => {
    expect(copy.identification.overCount(1, BOS_TAURUS, 2, 1)).toBe(
      'This commodity line lists 1 Bos taurus animals but you have entered details for 2. Remove 1 to continue.'
    )
  })

  it('Should label the route back to the animal count without naming a species', () => {
    expect(copy.identification.changeAnimalCount).toBe(
      'Change number of animals'
    )
    expect(copyCy.identification.changeAnimalCount).toBe(
      'Newid nifer yr anifeiliaid'
    )
  })

  it('Should interpolate capReached', () => {
    expect(copy.identification.errors.capReached(2)).toBe(
      'You have already entered details for all 2 animals — remove a record before adding another'
    )
  })
})

describe('GET commodities search — copy reaches the view', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should supply the page copy namespace and the shared chrome copy', async () => {
    const get = search.routes.find((route) => route.method === 'GET').handler
    const result = await driveHandler(get)
    expect(result.view.context.copy).toBe(copy.search)
    expect(result.view.context.pageTitle).toBe(copy.search.title)
    expect(result.view.context.sharedCopy.saveActions.saveAndContinue).toBe(
      'Save and continue'
    )
  })
})
