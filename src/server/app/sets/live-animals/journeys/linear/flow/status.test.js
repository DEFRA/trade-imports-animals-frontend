import { SET_ID } from '../../../set.js'
import { beforeAll, describe, expect, it } from 'vitest'

import { dispatchPages } from '../features/index.js'
import { completeNotification } from '../../../test-support.js'
import { buildDispatch } from '../../../../../flow/dispatch.js'
import { makeScopeFromEvaluation } from '../../../../../bridge/scope.js'
import { evaluateAnswers } from '../../../../../bridge/evaluation.js'
import { taskRows } from './task-rows.js'
import { rowParts } from '../../../../../flow/section-status.js'
import {
  readyForCheckYourAnswers,
  sectionObligationIds
} from '../../../../../flow/section-status.js'
import { answerSections } from './flow.js'
import {
  statusOf,
  NA,
  NOT_STARTED,
  IN_PROGRESS,
  FULFILLED,
  OPTIONAL
} from '../../../../../bridge/status/index.js'
import {
  BOS_TAURUS_ROW,
  EQUUS_CABALUS_ROW,
  FELIS_CATUS_ROW,
  REPTILES_CODE
} from '../features/commodities/search/test-support.js'

const happyPath = completeNotification()

const blankRows = {
  origin: NOT_STARTED,
  commodities: NOT_STARTED,
  importReason: NOT_STARTED,
  consignmentDetails: NOT_STARTED,
  animalIdentification: NOT_STARTED,
  additionalDetails: NOT_STARTED,
  arrivalDetails: NOT_STARTED,
  transitCountries: NA,
  transporter: NOT_STARTED,
  documents: OPTIONAL,
  addresses: NOT_STARTED
}

const blankSections = {
  start: NA,
  'about-the-consignment': NOT_STARTED,
  'description-of-the-goods': NOT_STARTED,
  'transport-and-arrival': NOT_STARTED,
  documents: OPTIONAL,
  'consignment-parties': NOT_STARTED
}

const fulfilled = (statuses) =>
  Object.fromEntries(Object.keys(statuses).map((id) => [id, FULFILLED]))

const cases = {
  'a blank journey': {
    answers: {},
    rows: blankRows,
    sections: blankSections,
    ready: false
  },
  'an origin-only journey': {
    answers: { countryOfOrigin: 'FR' },
    rows: { ...blankRows, origin: IN_PROGRESS },
    sections: { ...blankSections, 'about-the-consignment': IN_PROGRESS },
    ready: false
  },
  'a partial single-line journey owing an identifier record': {
    answers: {
      countryOfOrigin: 'FR',
      commodityLines: [{ commodityCode: BOS_TAURUS_ROW.commodityCode }]
    },
    rows: {
      ...blankRows,
      origin: IN_PROGRESS,
      commodities: IN_PROGRESS,
      animalIdentification: NOT_STARTED
    },
    sections: { ...blankSections, 'about-the-consignment': IN_PROGRESS },
    ready: false
  },
  'a line with a count and no identifier record': {
    answers: {
      countryOfOrigin: 'FR',
      commodityLines: [
        {
          ...BOS_TAURUS_ROW,
          numberOfAnimalsQuantity: '25'
        }
      ]
    },
    rows: {
      ...blankRows,
      origin: IN_PROGRESS,
      commodities: FULFILLED,
      consignmentDetails: FULFILLED,
      animalIdentification: NOT_STARTED
    },
    sections: { ...blankSections, 'about-the-consignment': IN_PROGRESS },
    ready: false
  },
  'the happy path': {
    answers: happyPath,
    rows: fulfilled(blankRows),
    sections: { ...fulfilled(blankSections), start: NA },
    ready: true
  },
  'the happy path with an empty required collection': {
    answers: { ...happyPath, commodityLines: [] },
    rows: {
      ...fulfilled(blankRows),
      commodities: NOT_STARTED,
      consignmentDetails: NOT_STARTED,
      animalIdentification: NOT_STARTED
    },
    sections: {
      ...fulfilled(blankSections),
      start: NA,
      'about-the-consignment': IN_PROGRESS
    },
    ready: false
  }
}

describe('statusOf — the presentation rollup', () => {
  beforeAll(() => {
    buildDispatch(SET_ID, dispatchPages)
  })

  describe.each(Object.entries(cases))(
    '%s',
    (_label, { answers, rows, sections, ready }) => {
      const requestState = () => {
        const evaluation = evaluateAnswers(answers)
        const inScope = makeScopeFromEvaluation(evaluation, answers).inScope
        return { evaluation, inScope }
      }

      it('Should roll each task row up to the expected status', () => {
        const { evaluation, inScope } = requestState()
        expect(
          Object.fromEntries(
            taskRows.map((row) => [
              row.id,
              statusOf(rowParts(row), answers, inScope, evaluation)
            ])
          )
        ).toEqual(rows)
      })

      it('Should roll each answer section up to the expected status', () => {
        const { evaluation, inScope } = requestState()
        expect(
          Object.fromEntries(
            answerSections.map((section) => [
              section.id,
              statusOf(
                sectionObligationIds(section),
                answers,
                inScope,
                evaluation
              )
            ])
          )
        ).toEqual(sections)
      })

      it('Should derive readiness for check-your-answers', () => {
        const { evaluation, inScope } = requestState()
        expect(readyForCheckYourAnswers(answers, inScope, evaluation)).toBe(
          ready
        )
      })
    }
  )
})

describe('statusOf — the commodities/identification facet split', () => {
  const inScope = new Set(['commodityLines'])
  const exceptIdentifiers = {
    collection: 'commodityLines',
    except: ['animalIdentifiers']
  }
  const onlyIdentifiers = {
    collection: 'commodityLines',
    only: ['animalIdentifiers']
  }

  const facetCases = [
    [{}, NOT_STARTED, NOT_STARTED],
    [
      { commodityLines: [{ commodityCode: BOS_TAURUS_ROW.commodityCode }] },
      IN_PROGRESS,
      NOT_STARTED
    ],
    [
      {
        commodityLines: [
          {
            ...BOS_TAURUS_ROW,
            numberOfAnimalsQuantity: '25'
          }
        ]
      },
      FULFILLED,
      NOT_STARTED
    ],
    [
      {
        commodityLines: [
          { commodityCode: BOS_TAURUS_ROW.commodityCode },
          { commodityCode: EQUUS_CABALUS_ROW.commodityCode }
        ]
      },
      IN_PROGRESS,
      NOT_STARTED
    ],
    [
      {
        commodityLines: [
          {
            commodityCode: BOS_TAURUS_ROW.commodityCode,
            animalIdentifiers: [{ animalIdentifierEarTag: 'UK123456789012' }]
          }
        ]
      },
      IN_PROGRESS,
      FULFILLED
    ],
    [
      {
        commodityLines: [
          {
            ...FELIS_CATUS_ROW,
            animalIdentifiers: [
              {
                permanentAddress: {
                  name: 'Owner',
                  addressLine1: '1 Farm Lane',
                  town: 'Yorkton',
                  postcode: 'YO1 1AA',
                  country: 'United Kingdom',
                  telephone: '01000 000000',
                  email: 'owner@example.test'
                }
              }
            ]
          }
        ]
      },
      IN_PROGRESS,
      IN_PROGRESS
    ]
  ]

  it('Should give the commodity facet and the identifiers facet the expected status for each answer set', () => {
    for (const [answers, exceptStatus, onlyStatus] of facetCases) {
      const evaluation = evaluateAnswers(answers)
      expect(statusOf([exceptIdentifiers], answers, inScope, evaluation)).toBe(
        exceptStatus
      )
      expect(statusOf([onlyIdentifiers], answers, inScope, evaluation)).toBe(
        onlyStatus
      )
    }
  })
})

describe('statusOf — the identifier record rule in isolation', () => {
  const inScope = new Set(['commodityLines'])
  const onlyIdentifiers = {
    collection: 'commodityLines',
    only: ['animalIdentifiers']
  }

  const cowLine = (quantity, identifiers) => ({
    ...BOS_TAURUS_ROW,
    numberOfAnimalsQuantity: quantity,
    animalIdentifiers: identifiers
  })

  const earTag = { animalIdentifierEarTag: 'UK123456789012' }

  const facetStatus = (answers) =>
    statusOf([onlyIdentifiers], answers, inScope, evaluateAnswers(answers))

  it('Should hold the identifiers facet In progress on one species holding fewer records than the animals it declares', () => {
    expect(facetStatus({ commodityLines: [cowLine('200', [earTag])] })).toBe(
      IN_PROGRESS
    )
  })

  it('Should leave the identifiers facet Not yet started on one species holding no record', () => {
    expect(facetStatus({ commodityLines: [cowLine('5', [])] })).toBe(
      NOT_STARTED
    )
  })

  it('Should block the identifiers facet while a second identified species carries no record', () => {
    expect(
      facetStatus({
        commodityLines: [
          cowLine('1', [earTag]),
          { commodityCode: EQUUS_CABALUS_ROW.commodityCode }
        ]
      })
    ).toBe(IN_PROGRESS)
  })

  it('Should fulfil the identifiers facet on one record per animal of each species', () => {
    expect(
      facetStatus({
        commodityLines: [
          cowLine('1', [earTag]),
          {
            ...EQUUS_CABALUS_ROW,
            numberOfAnimalsQuantity: '1',
            animalIdentifiers: [{ horseName: 'Shergar' }]
          }
        ]
      })
    ).toBe(FULFILLED)
  })

  it('Should block the identifiers facet while a species with no typed identifier of its own carries no record', () => {
    expect(
      facetStatus({
        commodityLines: [
          cowLine('1', [earTag]),
          { commodityCode: REPTILES_CODE }
        ]
      })
    ).toBe(IN_PROGRESS)
  })
})

describe('statusOf — the documents MAX_ENTRIES cap', () => {
  const inScope = new Set(['documents'])

  const completeDocuments = (count) => ({
    documents: Array.from({ length: count }, (_, index) => ({
      accompanyingDocumentType: 'ITAHC',
      accompanyingDocumentAttachmentType: 'PDF',
      accompanyingDocumentReference: `DOC-${index + 1}`,
      accompanyingDocumentDateOfIssue: { day: '01', month: '06', year: '2026' }
    }))
  })

  it('Should fulfil the documents part at the cap', () => {
    const answers = completeDocuments(15)
    expect(
      statusOf(['documents'], answers, inScope, evaluateAnswers(answers))
    ).toBe(FULFILLED)
  })

  it('Should block the documents part beyond the cap', () => {
    const answers = completeDocuments(16)
    expect(
      statusOf(['documents'], answers, inScope, evaluateAnswers(answers))
    ).toBe(IN_PROGRESS)
  })
})

describe('statusOf — optional documents', () => {
  it('Should keep a complete journey ready when no document has been started', () => {
    const answers = structuredClone(happyPath)
    delete answers.documents
    const evaluation = evaluateAnswers(answers)
    const inScope = makeScopeFromEvaluation(evaluation, answers).inScope

    expect(statusOf(['documents'], answers, inScope, evaluation)).toBe(OPTIONAL)
    expect(readyForCheckYourAnswers(answers, inScope, evaluation)).toBe(true)
  })
})
