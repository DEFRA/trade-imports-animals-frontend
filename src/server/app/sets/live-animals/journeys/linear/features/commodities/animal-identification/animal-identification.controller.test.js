import { REVIEW_SLUG } from '../../check-answers/page.js'
import { ecsLine } from '../../../../../../../../common/test-helpers/ecs-log-lines.js'
import { SET_BASE, SET_ID } from '../../../../../set.js'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'

import { hubPath, pagePath } from '../../../../../../../shared/paths.js'
import { additionalDetailsPage } from '../../additional-details/page.js'
import { buildDispatch } from '../../../../../../../flow/dispatch.js'
import { store } from '../../../../../../../engine/store.js'
import { configureRecords } from '../../../../../../../engine/persistence/records.js'
import { configureSession } from '../../../../../../../engine/persistence/session.js'
import { records as recordsStub } from '../../../../../../../services/persistence/records/stub/index.js'
import { session as sessionStub } from '../../../../../../../services/persistence/session/stub.js'
import {
  driveHandler,
  expectNoRefusalLogged,
  expectOneRefusalLogged,
  expectRemovalRefusedLogged,
  journeyLineLogged,
  journeyRequest,
  postHandlerOf,
  crumbProtectedServerMounting,
  stubH,
  unopenedPageLogged
} from '../../../../../../../engine/test-support.js'
import { HTTP_STATUS_BAD_REQUEST } from '../../../../../../../lib/http-status.js'
import { dispatchPages } from '../../index.js'
import { copy } from '../copy/copy.en.js'
import { itSendsBackToWhereTheTraderCameFrom } from '../../../../../../../engine/back-link-test-support.js'
import {
  seedFromFranceWithOneEarTaggedCattle,
  withOriginSaved
} from '../../../../../test-support.js'
import { TRAIL_START, withTrail } from '../../../../../../../shared/kit.js'
import { animalIdentificationPage, consignmentDetailsPage } from '../page.js'
import { lineKey } from '../search/selection/line-key.js'

import {
  BISON_BISON,
  BISON_BISON_ROW,
  BOS_TAURUS,
  BOS_TAURUS_ROW,
  CAPRA_HIRCUS,
  DOMESTIC_RABBITS_CODE,
  EQUUS_ASINUS,
  EQUUS_CABALUS,
  EQUUS_CABALUS_ROW,
  FELIS_CATUS,
  FELIS_CATUS_ROW,
  GALLUS_GALLUS,
  GALLUS_GALLUS_ROW,
  HATCHING_EGGS_CODE,
  MUSTELA_PUTORIUS_FURO,
  OSTRICHES_CODE,
  OVIS_ARIES,
  PARROTS_CODE,
  PHASIANIDAE,
  PIGEONS_CODE,
  PSITTACIFORMES,
  POULTRY_DAY_OLD_CHICKS_CODE,
  REPTILES_CODE,
  STRUTHIO,
  STRUTHIO_ROW,
  SUS_SCROFA_DOMESTICUS,
  labelFor,
  lineOf
} from '../search/test-support.js'

import * as animalIdentification from './animal-identification.controller.js'

const post = postHandlerOf(animalIdentification)
const getHandler = animalIdentification.routes.find(
  (route) => route.method === 'GET'
).handler

const MICROCHIP_FIELD_0 = 'animalIdentifierMicrochip-0'
const MICROCHIP_FIELD_1 = 'animalIdentifierMicrochip-1'
const PASSPORT_FIELD_0 = 'animalIdentifierPassport-0'
const PASSPORT_FIELD_1 = 'animalIdentifierPassport-1'
const TATTOO_FIELD_0 = 'animalIdentifierTattoo-0'
const EAR_TAG_FIELD_0 = 'animalIdentifierEarTag-0'
const EAR_TAG_FIELD_1 = 'animalIdentifierEarTag-1'
const IDENTIFICATION_NUMBER_0 = 'animalIdentifierIdentificationNumber-0'
const MICROCHIP_LABEL = 'Microchip or transponder'
const LEG_RING_LABEL = 'Leg ring or band'
const IDENTIFICATION_NUMBER_LABEL = 'Identification number'
const IDENTIFICATION_DETAILS_LABEL = 'Identification details'
const CLASSIFICATION_FIELD_0 = 'animalIdentifierClassification-0'
const CLASSIFICATION_LABEL = 'Classification'
const HATCHING_DATE_FIELD_0 = 'animalIdentifierHatchingDate-0'
const HATCHING_DATE_LABEL = 'Hatching date'
const PET_CODE_LABELS = ['Passport', MICROCHIP_LABEL, 'Tattoo']
const DESCRIPTION_FIELD_0 = 'description-0'
const IDENTIFICATION_DETAILS_FIELD_0 = 'identificationDetails-0'
const FREE_TEXT_FIELDS_0 = [DESCRIPTION_FIELD_0, IDENTIFICATION_DETAILS_FIELD_0]
const FREE_TEXT_COLUMN_HEADINGS = [
  'Animal',
  'Description',
  IDENTIFICATION_DETAILS_LABEL
]
const IDENTIFICATION_PAGE = 'commodities/identification'
const removeUnitAction = (line, unitIndex) =>
  `remove:${lineKey(line)}:${unitIndex}`
const BOS_TAURUS_1 = `${labelFor(BOS_TAURUS)} 1`
const SAVE_AND_ADD_ANOTHER = 'Save and add another'
const SAVE_AND_FINISH = 'Save and finish'
const IMPLICIT_SUBMIT = 'implicit-submit'
const EAR_TAG_REFUSED = 'Ear tag must be 58 characters or less'
const AT_LEAST_ONE_IDENTIFIER_REFUSED =
  'Enter at least one identifier for this animal'

const felisCatusLine = (extra = {}) => lineOf(FELIS_CATUS_ROW, extra)

const bosTaurusLine = (extra = {}) => lineOf(BOS_TAURUS_ROW, extra)

const bisonBisonLine = (extra = {}) => lineOf(BISON_BISON_ROW, extra)

const equusLine = (extra = {}) => lineOf(EQUUS_CABALUS_ROW, extra)

const poultryLine = (extra = {}) => lineOf(GALLUS_GALLUS_ROW, extra)

const viewContext = async (seed) => {
  const journey = await store.create()
  await store.seedAnswers(journey.journeyId, seed)
  const h = stubH()
  await getHandler(journeyRequest(journey.journeyId), h)
  return h.captured.view.context
}

const viewCards = async (seed) =>
  (await viewContext(seed)).sections.flatMap((section) => section.cards)

const typedValueOf = (view, fieldId) =>
  view.context.sections
    .flatMap((section) => section.cards)
    .flatMap((card) => card.fields)
    .find((field) => field.id === fieldId).value

const textsOf = (cells) => cells.map((cell) => cell.text)

const savedAnimalLabels = (card) =>
  card.savedAnimalsTable.rows.map(([animalCell]) => animalCell.text)

const savedAnimalsColumns = (card) =>
  textsOf(card.savedAnimalsTable.head.slice(0, -1))

const savedIdentifierColumns = (card) => savedAnimalsColumns(card).slice(1)

const savedIdentifierCells = (card, unitIndex) =>
  textsOf(card.savedAnimalsTable.rows[unitIndex].slice(1, -1))

const HIDDEN_ANIMAL_1 = '<span class="govuk-visually-hidden"> animal 1</span>'

const firstRemoveCellHtml = (card) => card.savedAnimalsTable.rows[0].at(-1).html

const SUITE =
  '#animalIdentificationController — the single card-per-species surface'

const additionalDetailsPath = (journeyId) =>
  pagePath(journeyId, additionalDetailsPage.slug)

const additionalDetailsAfterSaving = (journeyId) =>
  withTrail(additionalDetailsPath(journeyId), [animalIdentificationPage.slug])

const changeCountPath = (journeyId) =>
  withTrail(pagePath(journeyId, consignmentDetailsPage.slug), [
    animalIdentificationPage.slug
  ])

const setupIdentificationEngine = () => {
  beforeAll(() => {
    configureRecords(SET_ID, recordsStub)
    configureSession(SET_ID, sessionStub)
    buildDispatch(SET_ID, dispatchPages)
  })
  beforeEach(() => store.clear())
}

describe(`${SUITE} — the cards view`, () => {
  setupIdentificationEngine()

  it('Should render one card per species line with the N-of-M counter driven by the declared count', async () => {
    const [card] = await viewCards({
      commodityLines: [
        lineOf(BOS_TAURUS_ROW, {
          numberOfAnimalsQuantity: '2',
          animalIdentifiers: [{ animalIdentifierEarTag: 'UK1' }]
        })
      ]
    })
    expect(card.title).toBe(labelFor(BOS_TAURUS))
    expect(card.counter).toBe(
      `Enter details for ${labelFor(BOS_TAURUS)} 2 of 2`
    )
    expect(card.savedAnimalsTable.rows).toHaveLength(1)
    expect(savedAnimalLabels(card)[0]).toBe(BOS_TAURUS_1)
  })

  it('Should group the cards into one section per commodity code, headed by the code', async () => {
    const { sections } = await viewContext({
      commodityLines: [
        bosTaurusLine({ numberOfAnimalsQuantity: '2' }),
        bisonBisonLine({ numberOfAnimalsQuantity: '3' }),
        equusLine({ numberOfAnimalsQuantity: '1' })
      ]
    })
    expect(
      sections.map(({ heading, cards }) => [
        heading,
        cards.map((card) => card.title)
      ])
    ).toEqual([
      ['0102', [labelFor(BOS_TAURUS), labelFor(BISON_BISON)]],
      ['0101', [labelFor(EQUUS_CABALUS)]]
    ])
  })

  it('Should give a line with identifier fields and no number of animals no card while the summary still lists it', async () => {
    const context = await viewContext({ commodityLines: [felisCatusLine()] })
    expect(context.sections).toEqual([])
    expect(context.selectedCommodities).toEqual([
      {
        code: '01061900',
        labels: [labelFor(FELIS_CATUS)],
        count: ''
      }
    ])
  })

  it('Should show only the commodity-gated identifier fields per card — typed for 01061900 Felis catus, no fallbacks', async () => {
    const [card] = await viewCards({
      commodityLines: [felisCatusLine({ numberOfAnimalsQuantity: '2' })]
    })
    const labels = card.fields.map((field) => field.label)
    expect(labels).toEqual(PET_CODE_LABELS)
    const ids = card.fields.map((field) => field.id)
    expect(ids).toEqual([PASSPORT_FIELD_0, MICROCHIP_FIELD_0, TATTOO_FIELD_0])
  })

  it("Should order each commodity's entry fields by that commodity's own identifier list", async () => {
    const [bosTaurus] = await viewCards({
      commodityLines: [bosTaurusLine({ numberOfAnimalsQuantity: '2' })]
    })
    expect(bosTaurus.fields.map((field) => field.id)).toEqual([
      PASSPORT_FIELD_0,
      EAR_TAG_FIELD_0,
      IDENTIFICATION_NUMBER_0
    ])

    const [equusCabalus] = await viewCards({
      commodityLines: [equusLine({ numberOfAnimalsQuantity: '2' })]
    })
    expect(equusCabalus.fields.map((field) => field.label)).toEqual([
      'Passport',
      MICROCHIP_LABEL,
      copy.identification.identifierLabels.horseName
    ])
  })

  it('Should leave only the saved animals on a card once every animal is entered', async () => {
    const [card] = await viewCards({
      commodityLines: [
        bosTaurusLine({
          numberOfAnimalsQuantity: '3',
          animalIdentifiers: [
            { animalIdentifierEarTag: 'UK1' },
            { animalIdentifierEarTag: 'UK2' },
            { animalIdentifierEarTag: 'UK3' }
          ]
        })
      ]
    })
    expect(card.counter).toBeNull()
    expect(card.fields).toEqual([])
    expect(card.saveButtonText).toBeNull()
    expect(card.overCountText).toBeNull()
    expect(card.savedAnimalsTable.rows).toHaveLength(3)
    expect(firstRemoveCellHtml(card)).toContain(HIDDEN_ANIMAL_1)
  })

  it('Should name the count mismatch when the declared number drops below the entered records', async () => {
    const [card] = await viewCards({
      commodityLines: [
        lineOf(BOS_TAURUS_ROW, {
          numberOfAnimalsQuantity: '1',
          animalIdentifiers: [
            { animalIdentifierEarTag: 'UK1' },
            { animalIdentifierEarTag: 'UK2' }
          ]
        })
      ]
    })
    expect(card.counter).toBeNull()
    expect(card.overCountText).toBe(
      `This commodity line lists 1 ${labelFor(BOS_TAURUS)} animals but you have entered details for 2. Remove 1 to continue.`
    )
    expect(card.savedAnimalsTable.rows).toHaveLength(2)
    expect(firstRemoveCellHtml(card)).toContain(HIDDEN_ANIMAL_1)
  })
})

describe(`${SUITE} — the in-card save button`, () => {
  setupIdentificationEngine()

  it('Should invite another record while more than one animal is still outstanding', async () => {
    const [card] = await viewCards({
      commodityLines: [lineOf(BOS_TAURUS_ROW, { numberOfAnimalsQuantity: '3' })]
    })
    expect(card.saveButtonText).toBe(SAVE_AND_ADD_ANOTHER)
  })

  it('Should keep inviting another record when a saved line still has more than one animal outstanding', async () => {
    const [card] = await viewCards({
      commodityLines: [
        lineOf(BOS_TAURUS_ROW, {
          numberOfAnimalsQuantity: '3',
          animalIdentifiers: [{ animalIdentifierEarTag: 'UK1' }]
        })
      ]
    })
    expect(card.counter).toBe(
      `Enter details for ${labelFor(BOS_TAURUS)} 2 of 3`
    )
    expect(card.saveButtonText).toBe(SAVE_AND_ADD_ANOTHER)
  })

  it('Should finish the line on the last outstanding animal rather than inviting another', async () => {
    const [card] = await viewCards({
      commodityLines: [
        lineOf(BOS_TAURUS_ROW, {
          numberOfAnimalsQuantity: '2',
          animalIdentifiers: [{ animalIdentifierEarTag: 'UK1' }]
        })
      ]
    })
    expect(card.counter).toBe(
      `Enter details for ${labelFor(BOS_TAURUS)} 2 of 2`
    )
    expect(card.saveButtonText).toBe('Save and finish')
  })

  it('Should offer no in-card button on a line of one animal', async () => {
    const [card] = await viewCards({
      commodityLines: [lineOf(BOS_TAURUS_ROW, { numberOfAnimalsQuantity: '1' })]
    })
    expect(card.counter).toBe(
      `Enter details for ${labelFor(BOS_TAURUS)} 1 of 1`
    )
    expect(card.saveButtonText).toBeNull()
  })

  it('Should drop the button with the rest of the entry block once every animal is entered', async () => {
    const [card] = await viewCards({
      commodityLines: [
        lineOf(BOS_TAURUS_ROW, {
          numberOfAnimalsQuantity: '2',
          animalIdentifiers: [
            { animalIdentifierEarTag: 'UK1' },
            { animalIdentifierEarTag: 'UK2' }
          ]
        })
      ]
    })
    expect(card.counter).toBeNull()
    expect(card.saveButtonText).toBeNull()
  })

  it('Should still capture a one-animal record through the page primary', async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [
          lineOf(BOS_TAURUS_ROW, { numberOfAnimalsQuantity: '1' })
        ]
      }),
      payload: { 'animalIdentifierEarTag-0': 'UK1' }
    })
    expect(result.response).toEqual({
      redirect: additionalDetailsAfterSaving(result.journeyId)
    })
    expect(result.after.commodityLines[0].animalIdentifiers).toHaveLength(1)
    expect(
      result.after.commodityLines[0].animalIdentifiers[0].animalIdentifierEarTag
    ).toBe('UK1')
  })
})

describe(`${SUITE} — a commodity identified once per species`, () => {
  setupIdentificationEngine()

  const chickenFlockRecord = (flockId) => ({ animalIdentifierFlockId: flockId })

  it('Should offer the entry fields with no counter, no in-card button and no count mismatch on a line of 500 holding no record', async () => {
    const [card] = await viewCards({
      commodityLines: [poultryLine({ numberOfAnimalsQuantity: '500' })]
    })

    expect(card.fields.map((field) => field.id)).toEqual([
      'animalIdentifierFlockId-0',
      CLASSIFICATION_FIELD_0,
      ...FREE_TEXT_FIELDS_0,
      HATCHING_DATE_FIELD_0
    ])
    expect(card.counter).toBeNull()
    expect(card.saveButtonText).toBeNull()
    expect(card.overCountText).toBeNull()
    expect(card.savedAnimalsTable.rows).toEqual([])
  })

  it('Should leave only the saved record on a line of 500 once one record is saved', async () => {
    const [card] = await viewCards({
      commodityLines: [
        poultryLine({
          numberOfAnimalsQuantity: '500',
          animalIdentifiers: [chickenFlockRecord('FLOCK1')]
        })
      ]
    })

    expect(card.fields).toEqual([])
    expect(card.counter).toBeNull()
    expect(card.saveButtonText).toBeNull()
    expect(card.overCountText).toBeNull()
    expect(card.savedAnimalsTable.rows).toHaveLength(1)
  })

  it('Should list every saved record and name no count mismatch on a line of 500 holding 3 records', async () => {
    const [card] = await viewCards({
      commodityLines: [
        poultryLine({
          numberOfAnimalsQuantity: '500',
          animalIdentifiers: [
            chickenFlockRecord('FLOCK1'),
            chickenFlockRecord('FLOCK2'),
            chickenFlockRecord('FLOCK3')
          ]
        })
      ]
    })

    expect(card.fields).toEqual([])
    expect(card.overCountText).toBeNull()
    expect(card.savedAnimalsTable.rows).toHaveLength(3)
  })

  it('Should save the one record a line of 500 asks for through the page primary', async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [poultryLine({ numberOfAnimalsQuantity: '500' })]
      }),
      payload: { 'animalIdentifierFlockId-0': 'FLOCK1' }
    })

    expect(result.response).toEqual({
      redirect: additionalDetailsAfterSaving(result.journeyId)
    })
    expect(result.after.commodityLines[0].animalIdentifiers).toEqual([
      expect.objectContaining(chickenFlockRecord('FLOCK1'))
    ])
  })
})

describe(`${SUITE} — the Selected commodities summary`, () => {
  setupIdentificationEngine()

  it('Should summarise each commodity code with every species label and the total declared count', async () => {
    const context = await viewContext({
      commodityLines: [
        bosTaurusLine({ numberOfAnimalsQuantity: '2' }),
        bisonBisonLine({ numberOfAnimalsQuantity: '5' }),
        equusLine({ numberOfAnimalsQuantity: '3' })
      ]
    })
    expect(context.selectedCommodities).toEqual([
      {
        code: '0102',
        labels: [labelFor(BOS_TAURUS), labelFor(BISON_BISON)],
        count: '7'
      },
      {
        code: '0101',
        labels: [labelFor(EQUUS_CABALUS)],
        count: '3'
      }
    ])
  })

  it('Should offer the commodity question marked to return to identification details alongside the cards', async () => {
    const journey = await store.create()
    await store.seedAnswers(journey.journeyId, {
      commodityLines: [felisCatusLine({ numberOfAnimalsQuantity: '2' })]
    })
    const h = stubH()
    await getHandler(journeyRequest(journey.journeyId), h)
    const { addHref } = h.captured.view.context

    expect(addHref).toBe(
      `${pagePath(journey.journeyId, 'commodities')}?return=${encodeURIComponent(animalIdentificationPage.slug)}`
    )
  })

  it('Should point every card at the consignment-details page to change the animal count, with identification details on the trail', async () => {
    const journey = await store.create()
    await store.seedAnswers(journey.journeyId, {
      commodityLines: [
        lineOf(BOS_TAURUS_ROW, { numberOfAnimalsQuantity: '2' }),
        lineOf(FELIS_CATUS_ROW, { numberOfAnimalsQuantity: '3' })
      ]
    })
    const h = stubH()
    await getHandler(journeyRequest(journey.journeyId), h)
    const cards = h.captured.view.context.sections.flatMap(
      (section) => section.cards
    )

    expect(cards.map((card) => card.changeCountHref)).toEqual([
      changeCountPath(journey.journeyId),
      changeCountPath(journey.journeyId)
    ])
  })

  it('Should extend the trail on every card link when the trader arrived from check your answers', async () => {
    const journey = await store.create()
    await store.seedAnswers(journey.journeyId, {
      commodityLines: [
        lineOf(BOS_TAURUS_ROW, { numberOfAnimalsQuantity: '2' }),
        lineOf(FELIS_CATUS_ROW, { numberOfAnimalsQuantity: '3' })
      ]
    })
    const h = stubH()
    await getHandler(
      journeyRequest(journey.journeyId, { query: { from: REVIEW_SLUG } }),
      h
    )
    const cards = h.captured.view.context.sections.flatMap(
      (section) => section.cards
    )

    const expected = withTrail(
      pagePath(journey.journeyId, consignmentDetailsPage.slug),
      [REVIEW_SLUG, animalIdentificationPage.slug]
    )
    expect(cards.map((card) => card.changeCountHref)).toEqual([
      expected,
      expected
    ])
  })
})

describe(`${SUITE} — the saved-animals table`, () => {
  setupIdentificationEngine()

  it('Should head the table with every identifier asked of the species, not only the ones a saved record filled in', async () => {
    const [card] = await viewCards({
      commodityLines: [
        lineOf(BOS_TAURUS_ROW, {
          numberOfAnimalsQuantity: '2',
          animalIdentifiers: [{ animalIdentifierEarTag: 'UK1' }]
        })
      ]
    })
    expect(savedIdentifierColumns(card)).toEqual([
      'Passport',
      'Ear tag',
      IDENTIFICATION_NUMBER_LABEL
    ])
    expect(savedIdentifierCells(card, 0)).toEqual(['', 'UK1', ''])
  })

  it('Should number the rows within a commodity line by the species and the row position', async () => {
    const [card] = await viewCards({
      commodityLines: [
        lineOf(BOS_TAURUS_ROW, {
          numberOfAnimalsQuantity: '2',
          animalIdentifiers: [
            { animalIdentifierEarTag: 'UK1' },
            { animalIdentifierPassport: 'UK2' }
          ]
        })
      ]
    })
    expect(savedAnimalLabels(card)).toEqual([
      BOS_TAURUS_1,
      `${labelFor(BOS_TAURUS)} 2`
    ])
    expect(savedIdentifierCells(card, 1)).toEqual(['UK2', '', ''])
  })

  it('Should key each row by its own line\'s species so two commodity lines do not both start at "Animal 1"', async () => {
    const cards = await viewCards({
      commodityLines: [
        lineOf(BOS_TAURUS_ROW, {
          numberOfAnimalsQuantity: '2',
          animalIdentifiers: [{ animalIdentifierEarTag: 'UK1' }]
        }),
        lineOf(FELIS_CATUS_ROW, {
          numberOfAnimalsQuantity: '2',
          animalIdentifiers: [{ animalIdentifierPassport: 'UK2' }]
        })
      ]
    })
    expect(cards).toHaveLength(2)
    expect(savedAnimalLabels(cards[0])).toEqual([BOS_TAURUS_1])
    expect(savedAnimalLabels(cards[1])).toEqual([`${labelFor(FELIS_CATUS)} 1`])
  })

  it('Should fall back to the positional label when the line names no species', async () => {
    const [card] = await viewCards({
      commodityLines: [
        lineOf(BOS_TAURUS_ROW, {
          speciesLatinName: '',
          numberOfAnimalsQuantity: '2',
          animalIdentifiers: [{ animalIdentifierEarTag: 'UK1' }]
        })
      ]
    })
    expect(savedAnimalLabels(card)[0]).toBe('Animal 1')
  })

  it('Should head an 0101 Equus cabalus line with the three identifiers it carries', async () => {
    const [card] = await viewCards({
      commodityLines: [
        lineOf(EQUUS_CABALUS_ROW, {
          numberOfAnimalsQuantity: '2',
          animalIdentifiers: [{ horseName: 'Shergar' }]
        })
      ]
    })
    expect(savedIdentifierColumns(card)).toEqual([
      'Passport',
      MICROCHIP_LABEL,
      copy.identification.identifierLabels.horseName
    ])
    expect(savedIdentifierCells(card, 0)).toEqual(['', '', 'Shergar'])
  })
})

describe(`${SUITE} — Save and add another`, () => {
  setupIdentificationEngine()

  it("Should append the card's record and stay on the surface with the PRG redirect", async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [
          lineOf(BOS_TAURUS_ROW, { numberOfAnimalsQuantity: '2' })
        ]
      }),
      payload: { action: 'add:0', 'animalIdentifierEarTag-0': 'UK1' }
    })
    expect(result.response).toEqual({
      redirect: pagePath(result.journeyId, IDENTIFICATION_PAGE)
    })
    const [unit] = result.after.commodityLines[0].animalIdentifiers
    expect(unit.animalIdentifierEarTag).toBe('UK1')
    expect(result.after.commodityLines[0].animalIdentifiers).toHaveLength(1)
  })

  it('Should reject an empty Save and add another — never append a blank record, and log nothing', async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [bosTaurusLine({ numberOfAnimalsQuantity: '2' })]
      }),
      payload: { action: 'add:0', 'animalIdentifierEarTag-0': '' }
    })
    expect(result.view.context.errors[PASSPORT_FIELD_0]).toBe(
      AT_LEAST_ONE_IDENTIFIER_REFUSED
    )
    expect(result.view.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
    expect(result.after.commodityLines[0].animalIdentifiers).toBeUndefined()
    expectNoRefusalLogged(result.logger)
  })

  it("Should reject a blank card's own Save and add another beside a filled sibling, saving neither and keeping the sibling's value", async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [
          bosTaurusLine({ numberOfAnimalsQuantity: '2' }),
          felisCatusLine({ numberOfAnimalsQuantity: '2' })
        ]
      }),
      payload: { action: 'add:1', [EAR_TAG_FIELD_0]: 'UK1' }
    })
    expect(result.view.context.errors[PASSPORT_FIELD_1]).toBe(
      AT_LEAST_ONE_IDENTIFIER_REFUSED
    )
    expect(result.view.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
    expect(result.after.commodityLines[0].animalIdentifiers).toBeUndefined()
    expect(result.after.commodityLines[1].animalIdentifiers).toBeUndefined()
    expect(typedValueOf(result.view, EAR_TAG_FIELD_0)).toBe('UK1')
    expectNoRefusalLogged(result.logger)
  })

  it("Should reject a blank Save and finish on a line's last animal without appending it", async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [
          lineOf(BOS_TAURUS_ROW, {
            numberOfAnimalsQuantity: '2',
            animalIdentifiers: [{ animalIdentifierEarTag: 'UK1' }]
          })
        ]
      }),
      payload: { action: 'add:0' }
    })
    expect(result.view.context.errors[PASSPORT_FIELD_0]).toBe(
      AT_LEAST_ONE_IDENTIFIER_REFUSED
    )
    expect(result.view.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
    const [card] = result.view.context.sections.flatMap(
      (section) => section.cards
    )
    expect(card.saveButtonText).toBe(SAVE_AND_FINISH)
    expect(result.after.commodityLines[0].animalIdentifiers).toHaveLength(1)
    expectNoRefusalLogged(result.logger)
  })

  it('Should save one typed identifier with the rest blank and list it in the saved-animals table', async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [bosTaurusLine({ numberOfAnimalsQuantity: '2' })]
      }),
      payload: { action: 'add:0', [EAR_TAG_FIELD_0]: 'UK1' }
    })
    expect(result.view).toBeUndefined()
    expect(result.response).toEqual({
      redirect: pagePath(result.journeyId, IDENTIFICATION_PAGE)
    })

    const [card] = await viewCards(result.after)
    expect(savedIdentifierColumns(card)).toEqual([
      'Passport',
      'Ear tag',
      IDENTIFICATION_NUMBER_LABEL
    ])
    expect(savedIdentifierCells(card, 0)).toEqual(['', 'UK1', ''])
  })

  it('Should surface the engine cap rejection as a card-level error when a stale form posts once every animal is entered, and log the refusal', async () => {
    const result = await driveHandler(post, {
      seed: seedFromFranceWithOneEarTaggedCattle(),
      payload: { action: 'add:0', 'animalIdentifierEarTag-0': 'UK2' }
    })
    expect(result.after.commodityLines[0].animalIdentifiers).toHaveLength(1)
    const { errorSummary } = result.view.context
    expect(errorSummary.errorList).toHaveLength(1)
    expect(errorSummary.errorList[0].href).toBe('#identification-card-0')
    expect(result.view.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
    expectOneRefusalLogged(result.logger, {
      level: 'warn',
      journeyId: result.journeyId,
      errorCodes: [],
      reason: 'animal-identifier-cap-reached',
      lineIndex: 0,
      cap: 1
    })
  })

  it("Should save every card's typed animal when one card's Save and add another is pressed", async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [
          bosTaurusLine({ numberOfAnimalsQuantity: '2' }),
          bisonBisonLine({ numberOfAnimalsQuantity: '2' })
        ]
      }),
      payload: {
        action: 'add:0',
        [EAR_TAG_FIELD_0]: 'UK1',
        [EAR_TAG_FIELD_1]: 'UK2'
      }
    })
    expect(result.response).toEqual({
      redirect: pagePath(result.journeyId, IDENTIFICATION_PAGE)
    })
    const earTagsOf = (line) =>
      line.animalIdentifiers.map((unit) => unit.animalIdentifierEarTag)
    expect(earTagsOf(result.after.commodityLines[0])).toEqual(['UK1'])
    expect(earTagsOf(result.after.commodityLines[1])).toEqual(['UK2'])
  })

  it("Should refuse another card's over-long value on Save and add another, saving neither card and keeping both typed values", async () => {
    const tooLong = 'x'.repeat(59)
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [
          bosTaurusLine({ numberOfAnimalsQuantity: '2' }),
          bisonBisonLine({ numberOfAnimalsQuantity: '2' })
        ]
      }),
      payload: {
        action: 'add:1',
        [EAR_TAG_FIELD_0]: tooLong,
        [EAR_TAG_FIELD_1]: 'UK2'
      }
    })
    expect(result.view.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
    expect(result.view.context.errors).toEqual({
      [EAR_TAG_FIELD_0]: EAR_TAG_REFUSED
    })
    expect(typedValueOf(result.view, EAR_TAG_FIELD_0)).toBe(tooLong)
    expect(typedValueOf(result.view, EAR_TAG_FIELD_1)).toBe('UK2')
    expect(result.after.commodityLines[0].animalIdentifiers).toBeUndefined()
    expect(result.after.commodityLines[1].animalIdentifiers).toBeUndefined()
  })

  it('Should save a 58-character identifier typed with spaces around it without them', async () => {
    const identifier = 'x'.repeat(58)
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [bosTaurusLine({ numberOfAnimalsQuantity: '2' })]
      }),
      payload: { action: 'add:0', [EAR_TAG_FIELD_0]: `  ${identifier}  ` }
    })
    expect(
      result.after.commodityLines[0].animalIdentifiers.map(
        (unit) => unit.animalIdentifierEarTag
      )
    ).toEqual([identifier])
  })

  it('Should refuse a 59-character identifier with the field-named message', async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [bosTaurusLine({ numberOfAnimalsQuantity: '2' })]
      }),
      payload: { action: 'add:0', [EAR_TAG_FIELD_0]: 'x'.repeat(59) }
    })
    expect(result.view.context.errors[EAR_TAG_FIELD_0]).toBe(EAR_TAG_REFUSED)
    expect(result.after.commodityLines[0].animalIdentifiers).toBeUndefined()
  })
})

describe(`${SUITE} — Save and continue`, () => {
  setupIdentificationEngine()

  it('Should append the held record of a one-animal line then go on to Additional details', async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [bosTaurusLine({ numberOfAnimalsQuantity: '1' })]
      }),
      payload: { 'animalIdentifierEarTag-0': 'UK1' }
    })
    expect(result.response).toEqual({
      redirect: additionalDetailsAfterSaving(result.journeyId)
    })
    const [unit] = result.after.commodityLines[0].animalIdentifiers
    expect(unit.animalIdentifierEarTag).toBe('UK1')
    expect(result.after.commodityLines[0].animalIdentifiers).toHaveLength(1)
  })

  it('Should exit without appending when no form holds data — the zero-record pass', async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [bosTaurusLine({ numberOfAnimalsQuantity: '1' })]
      }),
      payload: {}
    })
    expect(result.response).toEqual({
      redirect: additionalDetailsAfterSaving(result.journeyId)
    })
    expect(result.after).toEqual(
      withOriginSaved({
        commodityLines: [bosTaurusLine({ numberOfAnimalsQuantity: '1' })]
      })
    )
  })

  it('Should save the one-animal line and leave a multi-animal line unsaved when both hold typed values', async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [
          bosTaurusLine({ numberOfAnimalsQuantity: '1' }),
          felisCatusLine({ numberOfAnimalsQuantity: '2' })
        ]
      }),
      payload: {
        'animalIdentifierEarTag-0': 'UK1',
        'animalIdentifierPassport-1': 'UK123456789'
      }
    })
    expect(
      result.after.commodityLines[0].animalIdentifiers[0].animalIdentifierEarTag
    ).toBe('UK1')
    expect(result.after.commodityLines[1].animalIdentifiers).toBeUndefined()
  })

  it('Should show no error for an over-long value typed into a multi-animal line', async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [bosTaurusLine({ numberOfAnimalsQuantity: '2' })]
      }),
      payload: { 'animalIdentifierEarTag-0': 'x'.repeat(59) }
    })
    expect(result.response).toEqual({
      redirect: additionalDetailsAfterSaving(result.journeyId)
    })
  })
})

describe(`${SUITE} — Save and return to overview`, () => {
  setupIdentificationEngine()

  it('Should exit to the overview without appending when every identifier is blank', async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [bosTaurusLine({ numberOfAnimalsQuantity: '1' })]
      }),
      payload: { exit: 'hub' }
    })
    expect(result.response).toEqual({ redirect: hubPath(result.journeyId) })
    expect(result.after.commodityLines[0].animalIdentifiers).toBeUndefined()
  })
})

describe(`${SUITE} — Enter in a field`, () => {
  setupIdentificationEngine()

  it('Should save the value typed into a multi-animal line after its existing records and stay on identification details', async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [
          lineOf(BOS_TAURUS_ROW, {
            numberOfAnimalsQuantity: '3',
            animalIdentifiers: [{ animalIdentifierEarTag: 'UK1' }]
          })
        ]
      }),
      payload: {
        action: IMPLICIT_SUBMIT,
        [EAR_TAG_FIELD_0]: 'UK2'
      }
    })
    expect(result.response).toEqual({
      redirect: pagePath(result.journeyId, IDENTIFICATION_PAGE)
    })
    const tags = result.after.commodityLines[0].animalIdentifiers.map(
      (unit) => unit.animalIdentifierEarTag
    )
    expect(tags).toEqual(['UK1', 'UK2'])
  })

  it('Should refuse an over-long value typed into a multi-animal line, keep it in the field and save nothing', async () => {
    const tooLong = 'x'.repeat(59)
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [bosTaurusLine({ numberOfAnimalsQuantity: '2' })]
      }),
      payload: { action: IMPLICIT_SUBMIT, [EAR_TAG_FIELD_0]: tooLong }
    })
    expect(result.view.context.errors[EAR_TAG_FIELD_0]).toBe(EAR_TAG_REFUSED)
    expect(typedValueOf(result.view, EAR_TAG_FIELD_0)).toBe(tooLong)
    expect(result.after.commodityLines[0].animalIdentifiers).toBeUndefined()
  })

  it('Should save the values typed into a one-animal line and a multi-animal line and stay on identification details', async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [
          bosTaurusLine({ numberOfAnimalsQuantity: '1' }),
          felisCatusLine({ numberOfAnimalsQuantity: '2' })
        ]
      }),
      payload: {
        action: IMPLICIT_SUBMIT,
        [EAR_TAG_FIELD_0]: 'UK1',
        'animalIdentifierPassport-1': 'UK123456789'
      }
    })
    expect(result.response).toEqual({
      redirect: pagePath(result.journeyId, IDENTIFICATION_PAGE)
    })
    const [oneAnimalLine, severalAnimalsLine] = result.after.commodityLines
    expect(
      oneAnimalLine.animalIdentifiers.map((unit) => unit.animalIdentifierEarTag)
    ).toEqual(['UK1'])
    expect(
      severalAnimalsLine.animalIdentifiers.map(
        (unit) => unit.animalIdentifierPassport
      )
    ).toEqual(['UK123456789'])
  })

  it('Should save the value typed into a one-animal line and go on to Additional details', async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [bosTaurusLine({ numberOfAnimalsQuantity: '1' })]
      }),
      payload: { action: IMPLICIT_SUBMIT, [EAR_TAG_FIELD_0]: 'UK1' }
    })
    expect(result.response).toEqual({
      redirect: additionalDetailsAfterSaving(result.journeyId)
    })
    expect(
      result.after.commodityLines[0].animalIdentifiers.map(
        (unit) => unit.animalIdentifierEarTag
      )
    ).toEqual(['UK1'])
  })
})

describe(`${SUITE} — Remove`, () => {
  setupIdentificationEngine()

  it('Should remove the named record on the remove POST and return to the surface — a freed slot reopens the entry form', async () => {
    const result = await driveHandler(post, {
      seed: seedFromFranceWithOneEarTaggedCattle(),
      payload: { action: removeUnitAction(BOS_TAURUS_ROW, 0) }
    })
    expect(result.response).toEqual({
      redirect: pagePath(result.journeyId, IDENTIFICATION_PAGE)
    })
    expect(result.after.commodityLines[0].animalIdentifiers).toBeUndefined()
  })

  it('Should remove a unit from the line its key names, even when that line is not first', async () => {
    const seed = {
      commodityLines: [
        felisCatusLine({
          numberOfAnimalsQuantity: '1',
          animalIdentifiers: [{ animalIdentifierMicrochip: 'MC1' }]
        }),
        lineOf(BOS_TAURUS_ROW, {
          numberOfAnimalsQuantity: '1',
          animalIdentifiers: [{ animalIdentifierEarTag: 'UK1' }]
        })
      ]
    }
    const result = await driveHandler(post, {
      seed,
      payload: { action: removeUnitAction(BOS_TAURUS_ROW, 0) }
    })
    expect(result.after.commodityLines[0].animalIdentifiers).toEqual([
      { animalIdentifierMicrochip: 'MC1' }
    ])
    expect(result.after.commodityLines[1].animalIdentifiers).toBeUndefined()
  })

  it('Should refuse a remove naming a line key the selection does not hold, and delete nothing', async () => {
    const seed = {
      commodityLines: [
        lineOf(BOS_TAURUS_ROW, {
          animalIdentifiers: [{ animalIdentifierEarTag: 'UK1' }]
        })
      ]
    }
    const result = await driveHandler(post, {
      seed,
      payload: { action: 'remove:9999|Not a line:0' }
    })
    expect(result.response.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
    expectRemovalRefusedLogged(result, {
      key: '9999|Not a line',
      unitIndex: 0,
      reason: 'no-commodity-line-for-key'
    })
    expect(result.after).toEqual(seed)
  })

  it('Should refuse a remove for an out-of-range unit index and delete nothing', async () => {
    const seed = {
      commodityLines: [
        lineOf(BOS_TAURUS_ROW, {
          animalIdentifiers: [{ animalIdentifierEarTag: 'UK1' }]
        })
      ]
    }
    const result = await driveHandler(post, {
      seed,
      payload: { action: removeUnitAction(BOS_TAURUS_ROW, 5) }
    })
    expect(result.response.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
    expectRemovalRefusedLogged(result, {
      lineIndex: 0,
      unitIndex: 5,
      reason: 'no-animal-identifier-at-index'
    })
    expect(result.after).toEqual(seed)
  })

  it('Should reject a remove POST carrying no CSRF crumb and serve no GET route that removes', async () => {
    const server = await crumbProtectedServerMounting(
      animalIdentification.routes,
      SET_BASE
    )

    const forged = await server.inject({
      method: 'POST',
      url: pagePath('journey-1', IDENTIFICATION_PAGE),
      payload: { action: removeUnitAction(BOS_TAURUS_ROW, 0) }
    })
    expect(forged.statusCode).toBe(403)

    const prefetched = await server.inject({
      method: 'GET',
      url: pagePath('journey-1', 'commodities/identification/0/0/remove')
    })
    expect(prefetched.statusCode).toBe(404)
  })
})

const MATRIX = [
  {
    commodityCode: '0102',
    speciesLatinName: BOS_TAURUS,
    fieldIds: [PASSPORT_FIELD_0, EAR_TAG_FIELD_0, IDENTIFICATION_NUMBER_0],
    columnHeadings: [
      'Animal',
      'Passport',
      'Ear tag',
      IDENTIFICATION_NUMBER_LABEL
    ]
  },
  {
    commodityCode: '0101',
    speciesLatinName: EQUUS_CABALUS,
    fieldIds: [PASSPORT_FIELD_0, MICROCHIP_FIELD_0, 'horseName-0'],
    columnHeadings: [
      'Animal',
      'Passport',
      MICROCHIP_LABEL,
      copy.identification.identifierLabels.horseName
    ]
  },
  {
    commodityCode: '0101',
    speciesLatinName: EQUUS_ASINUS,
    fieldIds: [PASSPORT_FIELD_0, MICROCHIP_FIELD_0],
    columnHeadings: ['Animal', 'Passport', 'Microchip or transponder']
  },
  {
    commodityCode: '0103',
    speciesLatinName: SUS_SCROFA_DOMESTICUS,
    fieldIds: [EAR_TAG_FIELD_0, IDENTIFICATION_NUMBER_0],
    columnHeadings: ['Animal', 'Ear tag', IDENTIFICATION_NUMBER_LABEL]
  },
  {
    commodityCode: '010410',
    speciesLatinName: OVIS_ARIES,
    fieldIds: [EAR_TAG_FIELD_0, IDENTIFICATION_NUMBER_0],
    columnHeadings: ['Animal', 'Ear tag', IDENTIFICATION_NUMBER_LABEL]
  },
  {
    commodityCode: '010420',
    speciesLatinName: CAPRA_HIRCUS,
    fieldIds: [MICROCHIP_FIELD_0, EAR_TAG_FIELD_0, IDENTIFICATION_NUMBER_0],
    columnHeadings: [
      'Animal',
      MICROCHIP_LABEL,
      'Ear tag',
      'Identification number'
    ]
  },
  {
    commodityCode: '01061900',
    speciesLatinName: FELIS_CATUS,
    fieldIds: [PASSPORT_FIELD_0, MICROCHIP_FIELD_0, TATTOO_FIELD_0],
    columnHeadings: ['Animal', 'Passport', MICROCHIP_LABEL, 'Tattoo']
  },
  {
    commodityCode: '01061900',
    speciesLatinName: 'Canis familiaris',
    fieldIds: [PASSPORT_FIELD_0, MICROCHIP_FIELD_0, TATTOO_FIELD_0],
    columnHeadings: ['Animal', 'Passport', MICROCHIP_LABEL, 'Tattoo']
  },
  {
    commodityCode: '01061900',
    speciesLatinName: MUSTELA_PUTORIUS_FURO,
    fieldIds: [PASSPORT_FIELD_0, MICROCHIP_FIELD_0, TATTOO_FIELD_0],
    columnHeadings: ['Animal', 'Passport', MICROCHIP_LABEL, 'Tattoo']
  },
  {
    commodityCode: '01061900',
    speciesLatinName: 'Equus burchelli',
    fieldIds: [PASSPORT_FIELD_0, MICROCHIP_FIELD_0, TATTOO_FIELD_0],
    columnHeadings: ['Animal', 'Passport', MICROCHIP_LABEL, 'Tattoo']
  },
  {
    commodityCode: REPTILES_CODE,
    speciesLatinName: 'Testudines',
    fieldIds: FREE_TEXT_FIELDS_0,
    columnHeadings: FREE_TEXT_COLUMN_HEADINGS
  },
  {
    commodityCode: DOMESTIC_RABBITS_CODE,
    speciesLatinName: 'Oryctolagus cuniculus',
    fieldIds: [MICROCHIP_FIELD_0],
    columnHeadings: ['Animal', MICROCHIP_LABEL]
  },
  {
    commodityCode: PIGEONS_CODE,
    speciesLatinName: 'Columba spp.',
    fieldIds: [CLASSIFICATION_FIELD_0, ...FREE_TEXT_FIELDS_0],
    columnHeadings: [
      'Animal',
      CLASSIFICATION_LABEL,
      'Description',
      IDENTIFICATION_DETAILS_LABEL
    ]
  },
  {
    commodityCode: PARROTS_CODE,
    speciesLatinName: PSITTACIFORMES,
    fieldIds: [
      MICROCHIP_FIELD_0,
      'animalIdentifierLegRing-0',
      DESCRIPTION_FIELD_0
    ],
    columnHeadings: ['Animal', MICROCHIP_LABEL, LEG_RING_LABEL, 'Description']
  },
  {
    commodityCode: HATCHING_EGGS_CODE,
    speciesLatinName: PHASIANIDAE,
    fieldIds: [
      CLASSIFICATION_FIELD_0,
      'eggMark-0',
      'identificationMark-0',
      DESCRIPTION_FIELD_0,
      'batchNumber-0',
      'animalIdentifierCollectionDate-0',
      'animalIdentifierProductionDate-0',
      HATCHING_DATE_FIELD_0
    ],
    columnHeadings: [
      'Animal',
      CLASSIFICATION_LABEL,
      'Egg mark',
      'Identification mark',
      'Description',
      'Batch number',
      'Collection date',
      'Production date',
      HATCHING_DATE_LABEL
    ]
  },
  {
    commodityCode: POULTRY_DAY_OLD_CHICKS_CODE,
    speciesLatinName: GALLUS_GALLUS,
    fieldIds: [
      'animalIdentifierFlockId-0',
      CLASSIFICATION_FIELD_0,
      ...FREE_TEXT_FIELDS_0,
      HATCHING_DATE_FIELD_0
    ],
    columnHeadings: [
      'Animal',
      'Flock ID',
      CLASSIFICATION_LABEL,
      'Description',
      IDENTIFICATION_DETAILS_LABEL,
      HATCHING_DATE_LABEL
    ]
  },
  {
    commodityCode: OSTRICHES_CODE,
    speciesLatinName: STRUTHIO,
    fieldIds: [
      MICROCHIP_FIELD_0,
      'animalIdentifierLegRing-0',
      'animalIdentifierMarkClip-0',
      'animalIdentifierUniqueCode-0',
      CLASSIFICATION_FIELD_0,
      ...FREE_TEXT_FIELDS_0
    ],
    columnHeadings: [
      'Animal',
      MICROCHIP_LABEL,
      LEG_RING_LABEL,
      'Mark or clip',
      'Unique code',
      CLASSIFICATION_LABEL,
      'Description',
      IDENTIFICATION_DETAILS_LABEL
    ]
  }
]

describe(`${SUITE} — identifier render matrix — model metadata per commodity code`, () => {
  setupIdentificationEngine()

  const renderFor = async (commodityCode, speciesLatinName) => {
    const [card] = await viewCards({
      commodityLines: [
        lineOf(
          { commodityCode, speciesLatinName },
          { numberOfAnimalsQuantity: '2' }
        )
      ]
    })
    return {
      fieldIds: card.fields.map((field) => field.id),
      columnHeadings: savedAnimalsColumns(card)
    }
  }

  it.each(MATRIX)(
    'Should render $fieldIds and head $columnHeadings for $commodityCode $speciesLatinName',
    async ({ commodityCode, speciesLatinName, fieldIds, columnHeadings }) => {
      const rendered = await renderFor(commodityCode, speciesLatinName)
      expect(rendered.fieldIds).toEqual(fieldIds)
      expect(rendered.columnHeadings).toEqual(columnHeadings)
    }
  )
})

describe(`${SUITE} — the classification`, () => {
  setupIdentificationEngine()

  it("Should refuse a classification that is not on the commodity's own list", async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [poultryLine({ numberOfAnimalsQuantity: '1' })]
      }),
      payload: { action: 'add:0', [CLASSIFICATION_FIELD_0]: 'WILD_STOCKS' }
    })

    expect(result.view.context.errors[CLASSIFICATION_FIELD_0]).toBe(
      copy.identification.errors.classificationNotAChoice
    )
    expect(result.view.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
    expect(result.after.commodityLines[0].animalIdentifiers).toBeUndefined()
  })

  it("Should accept a classification on the commodity's own list and save it as the stored code", async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [poultryLine({ numberOfAnimalsQuantity: '1' })]
      }),
      payload: { action: 'add:0', [CLASSIFICATION_FIELD_0]: 'GRANDPARENT' }
    })

    expect(result.view).toBeUndefined()
    expect(
      result.after.commodityLines[0].animalIdentifiers[0]
        .animalIdentifierClassification
    ).toBe('GRANDPARENT')
  })

  it('Should offer the select its commodity’s own values, led by the prompt', async () => {
    const [card] = await viewCards({
      commodityLines: [
        poultryLine({
          numberOfAnimalsQuantity: '2'
        })
      ]
    })
    const classification = card.fields.find(
      (field) => field.id === CLASSIFICATION_FIELD_0
    )

    expect(classification.items.map((item) => item.value)).toEqual([
      '',
      'BROILERS',
      'GRANDPARENT',
      'LAYING_PULLETS',
      'PARENTS',
      'PURE_LINE',
      'OTHERS'
    ])
    expect(classification.items[0].text).toBe(
      copy.identification.classificationSelectText
    )
    expect(classification.items[2].text).toBe(
      copy.identification.classifications.GRANDPARENT
    )
  })

  it('Should read a saved classification back in the saved-animals table by its label, not its stored code', async () => {
    const [card] = await viewCards({
      commodityLines: [
        poultryLine({
          numberOfAnimalsQuantity: '2',
          animalIdentifiers: [{ animalIdentifierClassification: 'PURE_LINE' }]
        })
      ]
    })

    expect(savedIdentifierCells(card, 0)).toContain(
      copy.identification.classifications.PURE_LINE
    )
    expect(savedIdentifierCells(card, 0)).not.toContain('PURE_LINE')
  })
})

describe(`${SUITE} — the hatching date`, () => {
  setupIdentificationEngine()

  it('Should refuse a hatching date that is not a real calendar date, showing back what was typed', async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [poultryLine({ numberOfAnimalsQuantity: '1' })]
      }),
      payload: { action: 'add:0', [HATCHING_DATE_FIELD_0]: '31/2/2026' }
    })

    expect(result.view.context.errors[HATCHING_DATE_FIELD_0]).toBe(
      copy.identification.errors.dateInvalid.animalIdentifierHatchingDate
    )
    expect(result.view.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
    expect(typedValueOf(result.view, HATCHING_DATE_FIELD_0)).toBe('31/2/2026')
    expect(result.after.commodityLines[0].animalIdentifiers).toBeUndefined()
  })

  it('Should save a real hatching date as its day, month and year parts', async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({
        commodityLines: [poultryLine({ numberOfAnimalsQuantity: '1' })]
      }),
      payload: { action: 'add:0', [HATCHING_DATE_FIELD_0]: '27/3/2026' }
    })

    expect(result.view).toBeUndefined()
    expect(
      result.after.commodityLines[0].animalIdentifiers[0]
        .animalIdentifierHatchingDate
    ).toEqual({ day: '27', month: '3', year: '2026' })
  })

  it('Should offer the date picker with the hatching-date label and the example hint', async () => {
    const [card] = await viewCards({
      commodityLines: [poultryLine({ numberOfAnimalsQuantity: '1' })]
    })
    const hatchingDate = card.fields.find(
      (field) => field.id === HATCHING_DATE_FIELD_0
    )

    expect(hatchingDate.datePicker.name).toBe(HATCHING_DATE_FIELD_0)
    expect(hatchingDate.datePicker.label.text).toBe(HATCHING_DATE_LABEL)
    expect(hatchingDate.datePicker.hint.text).toBe(copy.identification.dateHint)
  })

  it('Should read a saved hatching date back in the saved-animals table as d/m/yyyy text', async () => {
    const [card] = await viewCards({
      commodityLines: [
        poultryLine({
          numberOfAnimalsQuantity: '2',
          animalIdentifiers: [
            {
              animalIdentifierHatchingDate: {
                day: '27',
                month: '3',
                year: '2026'
              }
            }
          ]
        })
      ]
    })

    expect(savedIdentifierCells(card, 0)).toContain('27/3/2026')
  })
})

describe(`${SUITE} — a commodity asked for both free-text answers`, () => {
  setupIdentificationEngine()

  it('Should give an ostrich line a card asking for its four identifiers then both free-text answers, and keep it in the summary', async () => {
    const context = await viewContext({
      commodityLines: [
        lineOf(BOS_TAURUS_ROW, { numberOfAnimalsQuantity: '2' }),
        lineOf(STRUTHIO_ROW, { numberOfAnimalsQuantity: '3' })
      ]
    })
    expect(context.sections.map((section) => section.heading)).toEqual([
      '0102',
      '01063300'
    ])
    const [struthioCard] = context.sections[1].cards
    expect(struthioCard.fields.map((field) => field.id)).toEqual([
      MICROCHIP_FIELD_1,
      'animalIdentifierLegRing-1',
      'animalIdentifierMarkClip-1',
      'animalIdentifierUniqueCode-1',
      'animalIdentifierClassification-1',
      'description-1',
      'identificationDetails-1'
    ])
    expect(struthioCard.fields.map((field) => field.label)).toEqual([
      MICROCHIP_LABEL,
      'Leg ring or band',
      'Mark or clip',
      'Unique code',
      CLASSIFICATION_LABEL,
      'Description',
      'Identification details'
    ])
    expect(context.selectedCommodities).toEqual([
      {
        code: '0102',
        labels: [labelFor(BOS_TAURUS)],
        count: '2'
      },
      {
        code: '01063300',
        labels: [labelFor(STRUTHIO)],
        count: '3'
      }
    ])
  })

  it('Should keep a surviving card on its own commodity-line index when an earlier line has no number of animals', async () => {
    const context = await viewContext({
      commodityLines: [
        lineOf(STRUTHIO_ROW),
        lineOf(BOS_TAURUS_ROW, { numberOfAnimalsQuantity: '2' })
      ]
    })
    const cards = context.sections.flatMap((section) => section.cards)
    expect(cards).toHaveLength(1)
    expect(cards[0].index).toBe(1)
    expect(cards[0].anchor).toBe('identification-card-1')
    expect(cards[0].fields.map((field) => field.id)).toEqual([
      PASSPORT_FIELD_1,
      EAR_TAG_FIELD_1,
      'animalIdentifierIdentificationNumber-1'
    ])
  })
})

describe(`${SUITE} — a notification that holds no commodity line`, () => {
  setupIdentificationEngine()

  const requestPage = async (seed, query = {}) => {
    const journey = await store.create()
    await store.seedAnswers(journey.journeyId, seed)
    const h = stubH()
    const response = await getHandler(
      journeyRequest(journey.journeyId, { query }),
      h
    )
    return { journeyId: journey.journeyId, response, view: h.captured.view }
  }

  const untouchedEmptyAnswers = withOriginSaved({})

  it('Should carry the trail of a request for the page on to the page that asks for a commodity when the notification holds no commodity line', async () => {
    const { journeyId, response } = await requestPage(
      withOriginSaved({ commodityLines: [] }),
      { from: `${TRAIL_START.overview},${consignmentDetailsPage.slug}` }
    )
    expect(response).toEqual({
      redirect: withTrail(pagePath(journeyId, 'commodities'), [
        TRAIL_START.overview,
        consignmentDetailsPage.slug
      ])
    })
  })

  it('Should send a request for the page to What are you importing? when the notification has no commodities', async () => {
    const { journeyId, response, view } = await requestPage(
      withOriginSaved({
        commodityLines: []
      })
    )
    expect(view).toBeUndefined()
    expect(response).toEqual({
      redirect: pagePath(journeyId, 'commodities')
    })
  })

  it('Should carry a stale add post on without writing a record, logging the skip and the missing commodity code', async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({ commodityLines: [] }),
      payload: { action: 'add:0' }
    })
    expect(result.response).toEqual({
      redirect: pagePath(result.journeyId, 'commodities')
    })
    expect(result.view).toBeUndefined()
    expect(result.after).toEqual(untouchedEmptyAnswers)
    expect(result.logger.entries).toEqual([
      ecsLine(
        journeyLineLogged({
          level: 'info',
          message:
            'Animal identification skipped: the notification holds no commodity line to identify',
          journeyId: result.journeyId
        })
      ),
      ecsLine(
        unopenedPageLogged({
          journeyId: result.journeyId,
          savedPageId: 'animalIdentification',
          unopenedPageId: 'additional-details',
          missingAnswerIds: ['commodityCode']
        })
      )
    ])
  })

  it('Should carry a stale remove post on without deleting a record', async () => {
    const result = await driveHandler(post, {
      seed: withOriginSaved({ commodityLines: [] }),
      payload: { action: removeUnitAction(STRUTHIO_ROW, 0) }
    })
    expect(result.response).toEqual({
      redirect: pagePath(result.journeyId, 'commodities')
    })
    expect(result.view).toBeUndefined()
    expect(result.after).toEqual(untouchedEmptyAnswers)
  })
})

describe(`${SUITE} — the Back link`, () => {
  setupIdentificationEngine()

  itSendsBackToWhereTheTraderCameFrom(getHandler, {
    previousPage: consignmentDetailsPage.slug,
    seed: withOriginSaved({
      commodityLines: [bosTaurusLine({ numberOfAnimalsQuantity: '2' })]
    })
  })
})
