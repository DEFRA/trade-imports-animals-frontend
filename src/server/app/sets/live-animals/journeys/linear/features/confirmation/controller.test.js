import { SET_ID } from '../../../../set.js'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'

import {
  createPath,
  dashboardPath,
  pagePath
} from '../../../../../../shared/paths.js'
import { buildDispatch } from '../../../../../../flow/dispatch.js'
import {
  AMEND,
  DRAFT,
  configureRecords
} from '../../../../../../engine/persistence/records.js'
import { store } from '../../../../../../engine/store.js'
import { configureSession } from '../../../../../../engine/persistence/session.js'
import { records as recordsStub } from '../../../../../../services/persistence/records/stub/index.js'
import { session as sessionStub } from '../../../../../../services/persistence/session/stub.js'
import {
  amendmentOpened,
  authenticatedCredentials,
  driveHandler,
  itahcAnswers,
  journeyLineLogged,
  expectOneLogged,
  journeyRequest,
  stubH
} from '../../../../../../engine/test-support.js'
import { dispatchPages } from '../index.js'
import { declarationPage } from '../declaration/page.js'

import {
  BOS_TAURUS_ROW,
  EQUUS_CABALUS_ROW,
  GALLUS_GALLUS_ROW,
  HATCHING_EGGS_ROW
} from '../commodities/search/test-support.js'
import {
  lineWithRecords,
  seedFromFranceWithOneEarTaggedCattle,
  withOriginSaved
} from '../../../../test-support.js'

import * as confirmation from './controller.js'
import { copy } from './copy/copy.en.js'

const get = confirmation.routes.find((route) => route.method === 'GET').handler

const DOCUMENT = {
  accompanyingDocumentType: 'VETERINARY_HEALTH_CERTIFICATE',
  accompanyingDocumentAttachmentType: 'PDF',
  accompanyingDocumentReference: 'GBHC1234567890',
  accompanyingDocumentDateOfIssue: { day: '12', month: '12', year: '2025' }
}

const dateOf = (day, month) => ({ day, month, year: '2026' })

const BLANK_DATE = { day: '', month: '', year: '' }

const EVERY_HORSE_FIELD = {
  animalIdentifierPassport: 'GB-2026-0001',
  animalIdentifierMicrochip: '826000000000001',
  horseName: 'Shergar'
}

const EVERY_CATTLE_FIELD = {
  animalIdentifierPassport: 'UK123456789',
  animalIdentifierEarTag: 'UK1',
  animalIdentifierIdentificationNumber: 'ID-1'
}

const EVERY_CHICKEN_FIELD = {
  animalIdentifierFlockId: 'FLOCK-2026-001',
  animalIdentifierClassification: 'LAYING_PULLETS',
  description: 'Brown hens',
  identificationDetails: 'Leg band on the left',
  animalIdentifierHatchingDate: dateOf('27', '3')
}

const EVERY_HATCHING_EGG_FIELD = {
  animalIdentifierClassification: 'FERTILIZED_EGGS',
  eggMark: 'EGG-2026-001',
  identificationMark: 'MARK-2026-001',
  description: 'Pheasant eggs',
  batchNumber: 'BATCH-2026-001',
  animalIdentifierCollectionDate: dateOf('1', '3'),
  animalIdentifierProductionDate: dateOf('2', '3'),
  animalIdentifierHatchingDate: dateOf('27', '3')
}

const submittedView = async (seed) => {
  const { journeyId } = await store.create()
  if (seed) {
    await store.seedAnswers(journeyId, seed)
  }
  await store.submit(journeyId)
  const h = stubH()
  await get(journeyRequest(journeyId), h)
  return { journeyId, view: h.captured.view }
}

describe('GET /confirmation', () => {
  beforeAll(() => {
    configureRecords(SET_ID, recordsStub)
    configureSession(SET_ID, sessionStub)
    buildDispatch(SET_ID, dispatchPages)
  })
  beforeEach(() => store.clear())

  it('Should render the confirmation panel with the reference for a submitted notification', async () => {
    const { journeyId, view } = await submittedView()

    expect(view.context.pageTitle).toBe('Import notification submitted')
    expect(view.context.referenceNumber).toBe(journeyId)
  })

  it('Should not supply a submission date to the submitted page', async () => {
    const { view } = await submittedView()

    expect(view.context).not.toHaveProperty('submissionDate')
  })

  it('Should list the outstanding documents when nothing has been uploaded', async () => {
    const { view } = await submittedView()

    expect(view.context.outstandingItems).toEqual([copy.outstanding.documents])
  })

  it('Should list the outstanding documents when only a veterinary health certificate has been uploaded', async () => {
    const { view } = await submittedView({ documents: [DOCUMENT] })

    expect(view.context.outstandingItems).toEqual([copy.outstanding.documents])
  })

  it('Should list nothing outstanding when an ITAHC has been uploaded and no commodity line is recorded', async () => {
    const { view } = await submittedView({
      ...itahcAnswers()
    })

    expect(view.context.outstandingItems).toEqual([])
  })

  it.each([
    [
      'a horse record holds a microchip and a blank passport',
      lineWithRecords(EQUUS_CABALUS_ROW, {
        animals: 1,
        records: [{ ...EVERY_HORSE_FIELD, animalIdentifierPassport: '' }]
      })
    ],
    [
      'a cattle record holds an ear tag and a blank passport',
      lineWithRecords(BOS_TAURUS_ROW, {
        animals: 1,
        records: [{ ...EVERY_CATTLE_FIELD, animalIdentifierPassport: '' }]
      })
    ],
    [
      "a chicken line's one record holds a flock ID and a blank description",
      lineWithRecords(GALLUS_GALLUS_ROW, {
        animals: 500,
        records: [{ ...EVERY_CHICKEN_FIELD, description: '' }]
      })
    ],
    [
      "a hatching-egg line's one record holds an egg mark and a blank batch number",
      lineWithRecords(HATCHING_EGGS_ROW, {
        animals: 1000,
        records: [{ ...EVERY_HATCHING_EGG_FIELD, batchNumber: '' }]
      })
    ],
    [
      'a chicken record holds every identifier and free-text answer and a blank classification',
      lineWithRecords(GALLUS_GALLUS_ROW, {
        animals: 500,
        records: [
          { ...EVERY_CHICKEN_FIELD, animalIdentifierClassification: '' }
        ]
      })
    ],
    [
      'a chicken record holds every identifier, free-text answer and classification and a blank hatching date',
      lineWithRecords(GALLUS_GALLUS_ROW, {
        animals: 500,
        records: [
          { ...EVERY_CHICKEN_FIELD, animalIdentifierHatchingDate: BLANK_DATE }
        ]
      })
    ],
    [
      'a hatching-egg record holds every mark and the batch number and a blank collection date',
      lineWithRecords(HATCHING_EGGS_ROW, {
        animals: 1000,
        records: [
          {
            ...EVERY_HATCHING_EGG_FIELD,
            animalIdentifierCollectionDate: BLANK_DATE
          }
        ]
      })
    ]
  ])(
    'Should list the certificate item then the identifier item when %s',
    async (_case, line) => {
      const { view } = await submittedView(
        withOriginSaved({ commodityLines: [line] })
      )

      expect(view.context.outstandingItems).toEqual([
        copy.outstanding.documents,
        copy.outstanding.completeIdentifiers
      ])
    }
  )

  it('Should list the identifier item when the first line has every asked field filled and a later line has a blank one', async () => {
    const { view } = await submittedView(
      withOriginSaved({
        commodityLines: [
          lineWithRecords(BOS_TAURUS_ROW, {
            animals: 1,
            records: [EVERY_CATTLE_FIELD]
          }),
          lineWithRecords(GALLUS_GALLUS_ROW, {
            animals: 500,
            records: [{ ...EVERY_CHICKEN_FIELD, description: '' }]
          })
        ]
      })
    )

    expect(view.context.outstandingItems).toEqual([
      copy.outstanding.documents,
      copy.outstanding.completeIdentifiers
    ])
  })

  it('Should list only the certificate item when every field asked of every record is filled, on a per-animal line and a chicken line', async () => {
    const { view } = await submittedView(
      withOriginSaved({
        commodityLines: [
          lineWithRecords(BOS_TAURUS_ROW, {
            animals: 1,
            records: [EVERY_CATTLE_FIELD]
          }),
          lineWithRecords(GALLUS_GALLUS_ROW, {
            animals: 500,
            records: [EVERY_CHICKEN_FIELD]
          })
        ]
      })
    )

    expect(view.context.outstandingItems).toEqual([copy.outstanding.documents])
  })

  it('Should list only the identifier item when an ITAHC has been uploaded and a field asked of a record is blank', async () => {
    const { view } = await submittedView({
      ...seedFromFranceWithOneEarTaggedCattle(),
      ...itahcAnswers()
    })

    expect(view.context.outstandingItems).toEqual([
      copy.outstanding.completeIdentifiers
    ])
  })

  it('Should supply the create-a-notification action alongside the dashboard link', async () => {
    const { view } = await submittedView()

    expect(view.context.dashboardHref).toBe(dashboardPath())
    expect(view.context.createAction).toBe(createPath())
  })

  it.each([
    { notification: 'a draft', startingFrom: [], status: DRAFT },
    {
      notification: 'an amendment',
      startingFrom: [amendmentOpened()],
      status: AMEND
    }
  ])(
    'Should redirect $notification to its declaration and log the refusal',
    async ({ startingFrom, status }) => {
      const { journeyId, response, logger } = await driveHandler(get, {
        startingFrom
      })

      expect(response).toEqual({
        redirect: pagePath(journeyId, declarationPage.slug)
      })
      expectOneLogged(
        logger,
        journeyLineLogged({
          level: 'info',
          message: 'Confirmation refused',
          journeyId,
          reason: 'not-submitted',
          organisationId: authenticatedCredentials.organisationId,
          status
        })
      )
    }
  )
})
