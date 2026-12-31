import { describe, expect, it } from 'vitest'
import { ecsLine } from '../../../../../../../common/test-helpers/ecs-log-lines.js'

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
import {
  HUB_EXIT_FIELD,
  HUB_EXIT_VALUE,
  TRAIL_START,
  withTrail
} from '../../../../../../shared/kit.js'
import {
  useGerminalProductsSet,
  withGerminalOriginSaved
} from '../../../../test-support.js'
import { SET_ID } from '../../../../set.js'
import { dispatchPages } from '../index.js'

import * as identification from './identification.controller.js'
import { copy } from './copy/copy.en.js'
import { BOS_TAURUS_ROW } from './test-support.js'
import { seedTwoSpeciesOfOneCommodity } from './seed-test-support.js'

const quantities = ['3', '4']
const DONOR = 'Donor-7731'
const DONOR_FIELD = 'donorNameOrId-0'
const COLLECTION_FIELD = 'collectionDate-0'
const PRODUCTION_FIELD = 'productionDate-0'
const MARK_FIELD = 'identificationMark-0'
const NO_LINE_LOG_MESSAGE =
  'Identification details skipped: the notification holds no commodity line to identify'

const get = getHandlerOf(identification)
const post = postHandlerOf(identification)

const typedAnswers = {
  [DONOR_FIELD]: DONOR,
  [COLLECTION_FIELD]: '27/3/2026',
  [PRODUCTION_FIELD]: '2/4/2026',
  [MARK_FIELD]: 'MARK-5521',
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
      seed: seedTwoSpeciesOfOneCommodity({}, { quantities })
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
      seed: seedTwoSpeciesOfOneCommodity({}, { quantities })
    })

    expect(result.view.context.addHref).toBe(
      `${pagePath(result.journeyId, 'commodities')}?return=commodities%2Fidentification`
    )
  })

  it('Should ask the donor, the collection date, the production date and the identification mark in that order, and nothing else', async () => {
    const result = await driveHandler(get, {
      seed: seedTwoSpeciesOfOneCommodity({}, { quantities })
    })

    expect(panelsOf(result).map(fieldIdsOf)).toEqual([
      [DONOR_FIELD, COLLECTION_FIELD, PRODUCTION_FIELD, MARK_FIELD],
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
      seed: seedTwoSpeciesOfOneCommodity({}, { quantities })
    })

    const datePickers = panelsOf(result)[0]
      .fields.filter((field) => field.kind === 'date')
      .map((field) => field.picker)
    expect(datePickers.map((picker) => picker.id)).toEqual([
      COLLECTION_FIELD,
      PRODUCTION_FIELD
    ])
    expect(datePickers.map((picker) => picker.hint?.text)).toEqual([
      'For example, 27/03/2026',
      'For example, 27/03/2026'
    ])
  })

  it('Should show the saved answers again in each form', async () => {
    const result = await driveHandler(get, {
      seed: seedTwoSpeciesOfOneCommodity(
        {
          first: {
            donorNameOrId: DONOR,
            collectionDate: { day: '27', month: '3', year: '2026' },
            productionDate: '2/4/2026',
            identificationMark: 'MARK-5521'
          }
        },
        { quantities }
      )
    })

    const [donor, collection, production, mark] = panelsOf(result)[0].fields
    expect(donor.value).toBe(DONOR)
    expect(collection.picker.value).toBe('27/3/2026')
    expect(production.picker.value).toBe('2/4/2026')
    expect(mark.value).toBe('MARK-5521')
  })

  it('Should head the selected commodities count column Quantity (unit/pieces) and show the commodity row the total of its species quantities', async () => {
    const result = await driveHandler(get, {
      seed: seedTwoSpeciesOfOneCommodity({}, { quantities })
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
      seed: seedTwoSpeciesOfOneCommodity(
        {
          first: { quantity: '' },
          second: { quantity: '' }
        },
        { quantities }
      )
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
      expect(result.logger.entries[0]).toEqual(
        ecsLine({
          level: 'info',
          fields: { event: { reference: result.journeyId } },
          message: NO_LINE_LOG_MESSAGE
        })
      )
    }
  )

  it('Should send Back to Commodity details when Save and continue was pressed there', async () => {
    const result = await driveHandler(get, {
      seed: seedTwoSpeciesOfOneCommodity({}, { quantities }),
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
      seed: seedTwoSpeciesOfOneCommodity({}, { quantities }),
      startingFrom: [{ query: trailQuery(TRAIL_START.overview) }]
    })

    expectBackLinkIsPath(result, hubPath(result.journeyId))
  })
})

describe('POST Identification details', () => {
  it('Should save each species answers, keeping the dates as day, month and year, and open the arrival details page', async () => {
    const result = await driveHandler(post, {
      seed: seedTwoSpeciesOfOneCommodity({}, { quantities }),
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
      seed: seedTwoSpeciesOfOneCommodity({}, { quantities }),
      payload: { ...typedAnswers, [HUB_EXIT_FIELD]: HUB_EXIT_VALUE }
    })

    expect(result.response.redirect).toBe(hubPath(result.journeyId))
    expect(result.after.commodityLines[0]).toMatchObject({
      donorNameOrId: DONOR,
      collectionDate: { day: '27', month: '3', year: '2026' },
      productionDate: { day: '2', month: '4', year: '2026' },
      identificationMark: 'MARK-5521'
    })
  })

  it('Should render again at 500 with the typed answers and log the save fallback once when the save fails', async () => {
    const result = await driveHandler(post, {
      seed: seedTwoSpeciesOfOneCommodity({}, { quantities }),
      payload: typedAnswers,
      startingFrom: [refusingSaves(loggedBackendRefusal('save answers'))]
    })

    expect(result.response.statusCode).toBe(500)
    expect(result.view.context.recoverableError).toBe(true)
    expect(panelsOf(result)[0].fields[0].value).toBe(DONOR)
    expectOneSaveFallbackLogged(result.logger, { journeyId: result.journeyId })
  })
})

const BLANK_ANSWERS = Object.fromEntries(
  Object.keys(typedAnswers).map((field) => [field, ''])
)

const fieldOf = (panel, id) =>
  panel.fields.find((candidate) => (candidate.id ?? candidate.picker.id) === id)

const messageOf = (panel, id) => {
  const field = fieldOf(panel, id)
  return field.errorMessage?.text ?? field.picker?.errorMessage?.text
}

const valueOf = (panel, id) => {
  const field = fieldOf(panel, id)
  return field.value ?? field.picker.value
}

const summaryOf = ({ view }) =>
  view.context.errorSummary?.errorList.map(({ text, href }) => [text, href])

const postIdentificationAnswers = (answers, extra = {}) =>
  driveHandler(post, {
    seed: seedTwoSpeciesOfOneCommodity({}, { quantities }),
    payload: { ...BLANK_ANSWERS, ...answers, ...extra }
  })

const errors = copy.identification.errors
const WRONG_SHAPE_DATE = '2026-09-01'
const UNREAL_DATE = '31/02/2026'
const NO_SUCH_DAY_OR_MONTH_DATE = '99/99/2026'
const LONG_TEXT = 'x'.repeat(59)
const SAVING_TEXT = 'Ab 1-/.,é'.padEnd(58, 'z')
const ONE_DIGIT_PARTS_DATE = '1/9/2026'
const PAST_DATE = '1/1/1990'
const FUTURE_DATE = '31/12/2099'

describe('POST Identification details checks', () => {
  it.each([
    [DONOR_FIELD, LONG_TEXT, errors.donorNameOrIdMaxLength],
    [MARK_FIELD, LONG_TEXT, errors.identificationMarkMaxLength],
    [COLLECTION_FIELD, WRONG_SHAPE_DATE, errors.collectionDateFormat],
    [PRODUCTION_FIELD, WRONG_SHAPE_DATE, errors.productionDateFormat],
    [COLLECTION_FIELD, UNREAL_DATE, errors.collectionDateInvalid],
    [COLLECTION_FIELD, NO_SUCH_DAY_OR_MONTH_DATE, errors.collectionDateInvalid],
    [PRODUCTION_FIELD, UNREAL_DATE, errors.productionDateInvalid]
  ])(
    'Should refuse %s of %s at 400 with %s on the summary and on the field, keeping what was typed',
    async (field, typed, message) => {
      const result = await postIdentificationAnswers({ [field]: typed })

      expect(result.response.statusCode).toBe(400)
      expect(summaryOf(result)).toEqual([[message, `#${field}`]])
      expect(messageOf(panelsOf(result)[0], field)).toBe(message)
      expect(valueOf(panelsOf(result)[0], field)).toBe(typed)
      expect(result.after.commodityLines[0]).toEqual({
        ...BOS_TAURUS_ROW,
        quantity: '3'
      })
    }
  )

  it('Should keep what was typed in a refused date field', async () => {
    const result = await postIdentificationAnswers({
      [COLLECTION_FIELD]: UNREAL_DATE
    })

    const date = panelsOf(result)[0].fields.find(
      (field) => field.picker?.id === COLLECTION_FIELD
    ).picker
    expect(date.value).toBe(UNREAL_DATE)
  })

  it('Should save 58 characters of letters, digits, spaces and punctuation in the donor and the mark', async () => {
    const result = await postIdentificationAnswers({
      [DONOR_FIELD]: SAVING_TEXT,
      [MARK_FIELD]: SAVING_TEXT
    })

    expect(result.response.redirect).toBe(
      afterSavingOpensArrivalDetails(result.journeyId)
    )
    expect(result.after.commodityLines[0]).toMatchObject({
      donorNameOrId: SAVING_TEXT,
      identificationMark: SAVING_TEXT
    })
  })

  it.each([
    ['a one-digit day and month', ONE_DIGIT_PARTS_DATE],
    ['a past date', PAST_DATE],
    ['a future date', FUTURE_DATE]
  ])(
    'Should save %s as typed for the collection date',
    async (_title, typed) => {
      const result = await postIdentificationAnswers({
        [COLLECTION_FIELD]: typed
      })

      expect(result.after.commodityLines[0].collectionDate).toEqual({
        day: typed.split('/')[0],
        month: typed.split('/')[1],
        year: typed.split('/')[2]
      })
    }
  )

  it('Should save a production date earlier than the collection date', async () => {
    const result = await postIdentificationAnswers({
      [COLLECTION_FIELD]: ONE_DIGIT_PARTS_DATE,
      [PRODUCTION_FIELD]: '1/1/2020'
    })

    expect(result.response.redirect).toBe(
      afterSavingOpensArrivalDetails(result.journeyId)
    )
    expect(result.after.commodityLines[0].productionDate).toEqual({
      day: '1',
      month: '1',
      year: '2020'
    })
  })

  it.each([
    ['a wholly blank form', {}],
    ['a form with only a mark', { [MARK_FIELD]: 'M1' }]
  ])(
    'Should save %s with no error summary and open Arrival details',
    async (_title, answers) => {
      const result = await postIdentificationAnswers(answers)

      expect(result.view).toBeUndefined()
      expect(result.response.redirect).toBe(
        afterSavingOpensArrivalDetails(result.journeyId)
      )
    }
  )

  it('Should list several errors in the order the fields are asked, each linking to its own field', async () => {
    const result = await postIdentificationAnswers({
      [DONOR_FIELD]: LONG_TEXT,
      [COLLECTION_FIELD]: WRONG_SHAPE_DATE,
      [PRODUCTION_FIELD]: UNREAL_DATE,
      [MARK_FIELD]: LONG_TEXT
    })

    expect(summaryOf(result)).toEqual([
      [errors.donorNameOrIdMaxLength, `#${DONOR_FIELD}`],
      [errors.collectionDateFormat, `#${COLLECTION_FIELD}`],
      [errors.productionDateInvalid, `#${PRODUCTION_FIELD}`],
      [errors.identificationMarkMaxLength, `#${MARK_FIELD}`]
    ])
    expect(result.view.context.errorSummary.titleText).toBe(
      'There is a problem'
    )
  })

  it('Should ignore identification answers posted for a line the notification does not have', async () => {
    const result = await postIdentificationAnswers({
      'donorNameOrId-7': LONG_TEXT
    })

    expect(result.view).toBeUndefined()
    expect(result.response.redirect).toBe(
      afterSavingOpensArrivalDetails(result.journeyId)
    )
  })

  it('Should list the first species errors before the second species errors', async () => {
    const result = await postIdentificationAnswers({
      [MARK_FIELD]: LONG_TEXT,
      'donorNameOrId-1': LONG_TEXT
    })

    expect(summaryOf(result).map(([, href]) => href)).toEqual([
      `#${MARK_FIELD}`,
      '#donorNameOrId-1'
    ])
  })

  it('Should give Save and return to overview the same errors in the same order as Save and continue, and stay on the page', async () => {
    const answers = {
      [DONOR_FIELD]: LONG_TEXT,
      [COLLECTION_FIELD]: UNREAL_DATE
    }

    const hub = await postIdentificationAnswers(answers, {
      [HUB_EXIT_FIELD]: HUB_EXIT_VALUE
    })
    const next = await postIdentificationAnswers(answers)

    expect(hub.response.statusCode).toBe(400)
    expect(summaryOf(hub)).toEqual(summaryOf(next))
    expect(summaryOf(hub)).toHaveLength(2)
  })

  it('Should report a stored over-long donor against its field when read through the page validation', async () => {
    const { errors: stored } = await identification.meta.validation.onStored({
      commodityLines: [{ ...BOS_TAURUS_ROW, donorNameOrId: LONG_TEXT }]
    })

    expect(stored).toEqual({
      [DONOR_FIELD]: errors.donorNameOrIdMaxLength
    })
  })
})

const reopen = (saved) =>
  driveHandler(get, { journeyId: saved.journeyId, seed: saved.after })

const shownValuesOf = (panel) =>
  panel.fields.map((field) => field.value ?? field.picker.value)

describe('GET Identification details after a save', () => {
  it.each([
    ['Save and continue', {}],
    ['Save and return to overview', { [HUB_EXIT_FIELD]: HUB_EXIT_VALUE }]
  ])(
    'Should show the four answers saved with %s again when the page is reopened',
    async (_button, pressed) => {
      const saved = await driveHandler(post, {
        seed: seedTwoSpeciesOfOneCommodity({}, { quantities }),
        payload: { ...typedAnswers, ...pressed }
      })

      const reopened = await reopen(saved)

      expect(shownValuesOf(panelsOf(reopened)[0])).toEqual([
        DONOR,
        '27/3/2026',
        '2/4/2026',
        'MARK-5521'
      ])
    }
  )

  it.each([
    ['a one-digit day and month', ONE_DIGIT_PARTS_DATE, ONE_DIGIT_PARTS_DATE],
    ['a past date', PAST_DATE, PAST_DATE],
    ['a future date', FUTURE_DATE, FUTURE_DATE],
    [
      'a production date earlier than the collection date',
      ONE_DIGIT_PARTS_DATE,
      '1/1/2020'
    ]
  ])(
    'Should save %s with no error and show both dates again as typed when the page is reopened',
    async (_title, collection, production) => {
      const saved = await postIdentificationAnswers({
        [COLLECTION_FIELD]: collection,
        [PRODUCTION_FIELD]: production
      })

      const reopened = await reopen(saved)

      expect(saved.view).toBeUndefined()
      expect(shownValuesOf(panelsOf(reopened)[0]).slice(1, 3)).toEqual([
        collection,
        production
      ])
    }
  )
})
