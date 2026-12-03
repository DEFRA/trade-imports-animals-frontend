import { describe, expect, it } from 'vitest'

import {
  expectBackLinkIsPath,
  expectOneSaveFallbackLogged,
  getHandlerOf,
  loggedBackendRefusal,
  postHandlerOf,
  refusingSaves,
  driveHandler,
  trailQuery,
  useStubbedJourney
} from '../../../../../../engine/test-support.js'
import { pagePath, hubPath } from '../../../../../../shared/paths.js'
import { TRAIL_START, withTrail } from '../../../../../../shared/kit.js'
import {
  useGerminalProductsSet,
  withGerminalOriginSaved
} from '../../../../test-support.js'
import { SET_ID } from '../../../../set.js'
import { dispatchPages } from '../index.js'

import * as identification from './identification.controller.js'
import { BOS_TAURUS_ROW } from './test-support.js'

const DONOR = 'Donor-7731'
const NO_LINE_LOG_MESSAGE =
  'Identification details skipped: the notification holds no commodity line to identify'

const get = getHandlerOf(identification)
const post = postHandlerOf(identification)

const BUBALUS_ROW = {
  commodityCode: BOS_TAURUS_ROW.commodityCode,
  speciesLatinName: 'Bubalus bubalis',
  speciesCommonName: 'Water Buffalo'
}

const seedTwoSpeciesOfOneCommodity = (lines = {}) =>
  withGerminalOriginSaved({
    commodityLines: [
      { ...BOS_TAURUS_ROW, quantity: '3', ...lines.first },
      { ...BUBALUS_ROW, quantity: '4', ...lines.second }
    ]
  })

const typedAnswers = {
  'donorNameOrId-0': DONOR,
  'collectionDate-0': '27/3/2026',
  'productionDate-0': '2/4/2026',
  'identificationMark-0': 'MARK-5521',
  'donorNameOrId-1': 'Donor-9',
  'collectionDate-1': '',
  'productionDate-1': '',
  'identificationMark-1': ''
}

const panelsOf = ({ view }) =>
  view.context.sections.flatMap((section) => section.panels)

const fieldIdsOf = (panel) =>
  panel.fields.map((field) => field.id ?? field.picker.id)

const afterSavingOpensArrivalDetails = (journeyId) =>
  withTrail(pagePath(journeyId, 'port-of-entry'), [
    'commodities/identification'
  ])

useGerminalProductsSet()
useStubbedJourney(SET_ID, dispatchPages)

describe('GET Identification details', () => {
  it('Should give each species one panel with its species heading, its change link and its form heading', async () => {
    const result = await driveHandler(get, {
      seed: seedTwoSpeciesOfOneCommodity()
    })

    expect(
      panelsOf(result).map(({ title, formHeading }) => [title, formHeading])
    ).toEqual([
      [
        'Bos taurus (Domestic Cattle)',
        'Enter details for Bos taurus (Domestic Cattle)'
      ],
      [
        'Bubalus bubalis (Water Buffalo)',
        'Enter details for Bubalus bubalis (Water Buffalo)'
      ]
    ])
    expect(panelsOf(result)[0].changeCountHref).toContain(
      '/consignment-details'
    )
  })

  it('Should open commodity search from Add another commodity with Identification details as its return', async () => {
    const result = await driveHandler(get, {
      seed: seedTwoSpeciesOfOneCommodity()
    })

    expect(result.view.context.addHref).toBe(
      `${pagePath(result.journeyId, 'commodities')}?return=commodities%2Fidentification`
    )
  })

  it('Should ask the donor, the collection date, the production date and the identification mark in that order, and nothing else', async () => {
    const result = await driveHandler(get, {
      seed: seedTwoSpeciesOfOneCommodity()
    })

    expect(panelsOf(result).map(fieldIdsOf)).toEqual([
      [
        'donorNameOrId-0',
        'collectionDate-0',
        'productionDate-0',
        'identificationMark-0'
      ],
      [
        'donorNameOrId-1',
        'collectionDate-1',
        'productionDate-1',
        'identificationMark-1'
      ]
    ])
    expect(
      panelsOf(result)[0].fields.map(
        (field) => field.label ?? field.picker.label.text
      )
    ).toEqual([
      'Donor name/ID',
      'Collection date',
      'Production date',
      'Identification number/mark'
    ])
  })

  it('Should hint the collection date and the production date with For example, 27/03/2026', async () => {
    const result = await driveHandler(get, {
      seed: seedTwoSpeciesOfOneCommodity()
    })

    const datePickers = panelsOf(result)[0]
      .fields.filter((field) => field.kind === 'date')
      .map((field) => field.picker)
    expect(datePickers.map((picker) => picker.id)).toEqual([
      'collectionDate-0',
      'productionDate-0'
    ])
    expect(datePickers.map((picker) => picker.hint?.text)).toEqual([
      'For example, 27/03/2026',
      'For example, 27/03/2026'
    ])
  })

  it('Should show the saved answers again in each form', async () => {
    const result = await driveHandler(get, {
      seed: seedTwoSpeciesOfOneCommodity({
        first: {
          donorNameOrId: DONOR,
          collectionDate: { day: '27', month: '3', year: '2026' },
          productionDate: '2/4/2026',
          identificationMark: 'MARK-5521'
        }
      })
    })

    const [donor, collection, production, mark] = panelsOf(result)[0].fields
    expect(donor.value).toBe(DONOR)
    expect(collection.picker.value).toBe('27/3/2026')
    expect(production.picker.value).toBe('2/4/2026')
    expect(mark.value).toBe('MARK-5521')
  })

  it('Should head the selected commodities count column Quantity (unit/pieces) and show the commodity row the total of its species quantities', async () => {
    const result = await driveHandler(get, {
      seed: seedTwoSpeciesOfOneCommodity()
    })

    const { head, rows } = result.view.context.selectedTable
    expect(head.map((cell) => cell.text ?? cell.html)).toEqual([
      'Commodity code',
      'Species',
      'Quantity (unit/pieces)',
      '<span class="govuk-visually-hidden">Actions</span>'
    ])
    expect(rows[0][2]).toEqual({ text: '7' })
  })

  it('Should show a blank count for a commodity whose species have no quantity answered', async () => {
    const result = await driveHandler(get, {
      seed: seedTwoSpeciesOfOneCommodity({
        first: { quantity: '' },
        second: { quantity: '' }
      })
    })

    expect(result.view.context.selectedTable.rows[0][2]).toEqual({ text: '' })
  })

  it.each([
    ['GET', get],
    ['POST', post]
  ])(
    'Should move on and log once with the journey id on a %s when the notification holds no commodity line',
    async (_method, handler) => {
      const result = await driveHandler(handler, {
        seed: withGerminalOriginSaved({ commodityLines: [] }),
        payload: typedAnswers
      })

      expect(result.response.redirect).toBe(
        pagePath(result.journeyId, 'commodities')
      )
      expect(result.logger.entries[0]).toEqual({
        level: 'info',
        fields: { journeyId: result.journeyId },
        message: NO_LINE_LOG_MESSAGE
      })
    }
  )

  it('Should send Back to Commodity details when Save and continue was pressed there', async () => {
    const result = await driveHandler(get, {
      seed: seedTwoSpeciesOfOneCommodity(),
      startingFrom: [
        { query: trailQuery(TRAIL_START.overview, 'consignment-details') }
      ]
    })

    expectBackLinkIsPath(
      result,
      withTrail(pagePath(result.journeyId, 'consignment-details'), [
        TRAIL_START.overview
      ])
    )
  })

  it('Should send Back to the overview when opened from the overview', async () => {
    const result = await driveHandler(get, {
      seed: seedTwoSpeciesOfOneCommodity(),
      startingFrom: [{ query: trailQuery(TRAIL_START.overview) }]
    })

    expectBackLinkIsPath(result, hubPath(result.journeyId))
  })
})

describe('POST Identification details', () => {
  it('Should save each species answers, keeping the dates as day, month and year, and open the arrival details page', async () => {
    const result = await driveHandler(post, {
      seed: seedTwoSpeciesOfOneCommodity(),
      payload: typedAnswers
    })

    expect(result.response.redirect).toBe(
      afterSavingOpensArrivalDetails(result.journeyId)
    )
    expect(result.after.commodityLines[0]).toMatchObject({
      quantity: '3',
      donorNameOrId: DONOR,
      collectionDate: { day: '27', month: '3', year: '2026' },
      productionDate: { day: '2', month: '4', year: '2026' },
      identificationMark: 'MARK-5521'
    })
    expect(result.after.commodityLines[1]).toMatchObject({
      donorNameOrId: 'Donor-9',
      collectionDate: { day: '', month: '', year: '' },
      identificationMark: ''
    })
  })

  it('Should save the same answers and return to the overview when Save and return to overview is pressed', async () => {
    const result = await driveHandler(post, {
      seed: seedTwoSpeciesOfOneCommodity(),
      payload: { ...typedAnswers, exit: 'hub' }
    })

    expect(result.response.redirect).toBe(hubPath(result.journeyId))
    expect(result.after.commodityLines[0]).toMatchObject({
      donorNameOrId: DONOR,
      collectionDate: { day: '27', month: '3', year: '2026' },
      productionDate: { day: '2', month: '4', year: '2026' },
      identificationMark: 'MARK-5521'
    })
  })

  it('Should keep a date that is not day, month and year text as typed', async () => {
    const result = await driveHandler(post, {
      seed: seedTwoSpeciesOfOneCommodity(),
      payload: { ...typedAnswers, 'collectionDate-0': 'last spring' }
    })

    expect(result.after.commodityLines[0].collectionDate).toBe('last spring')
  })

  it('Should render again at 500 with the typed answers and log the save fallback once when the save fails', async () => {
    const result = await driveHandler(post, {
      seed: seedTwoSpeciesOfOneCommodity(),
      payload: typedAnswers,
      startingFrom: [refusingSaves(loggedBackendRefusal('save answers'))]
    })

    expect(result.response.statusCode).toBe(500)
    expect(result.view.context.recoverableError).toBe(true)
    expect(panelsOf(result)[0].fields[0].value).toBe(DONOR)
    expectOneSaveFallbackLogged(result.logger, { journeyId: result.journeyId })
  })
})
