import { describe, expect, it } from 'vitest'

import {
  completeGerminalNotification,
  germinalBovineLine,
  useGerminalProductsSet
} from '../../../../test-support.js'
import { SET_ID } from '../../../../set.js'
import { reviewedConcurrencyTokensCookie } from '../../../../../../engine/persistence/session.js'
import { store } from '../../../../../../engine/store.js'
import {
  journeyRequest,
  postHandlerOf,
  stubH,
  useStubbedJourney
} from '../../../../../../engine/test-support.js'
import { pagePath } from '../../../../../../shared/paths.js'
import * as declaration from '../declaration/controller.js'
import { dispatchPages } from '../index.js'
import { copy as documentsCopy } from '../documents/copy/copy.en.js'
import { routes } from './controller.js'

const getHandler = routes.find((route) => route.method === 'GET').handler

const PENDING_FILENAME = 'notes-never-scans.pdf'
const REJECTED_FILENAME = 'virus-alert.pdf'

const IDENTIFIED_LINE = {
  ...germinalBovineLine,
  quantity: '12',
  totalGrossWeight: '12.5',
  numberOfPackages: '3',
  donorNameOrId: 'Donor 7',
  collectionDate: { day: '27', month: '3', year: '2026' }
}

const scannedDocument = (uploadId, filename) => ({
  accompanyingDocumentReference: `ITAHC-${uploadId}`,
  accompanyingDocumentType: 'ITAHC',
  accompanyingDocumentAttachmentType: 'PDF',
  accompanyingDocumentDateOfIssue: { day: '1', month: '12', year: '2026' },
  uploadId,
  filename
})

const completeNotificationHolding = (documents) => ({
  ...completeGerminalNotification([IDENTIFIED_LINE]),
  documents
})

const continueFromReview = async (seed) => {
  const { journeyId } = await store.create()
  await store.seedAnswers(journeyId, seed)
  const { concurrencyToken } = await store.get(journeyId)
  const request = journeyRequest(journeyId)
  const response = await postHandlerOf(declaration)(
    {
      ...request,
      payload: { step: 'review', concurrencyToken: `${concurrencyToken}` },
      state: {
        ...request.state,
        [reviewedConcurrencyTokensCookie()]: {
          [journeyId]: concurrencyToken
        }
      }
    },
    stubH()
  )
  return { journeyId, response }
}

const documentCardErrorsAfterRefusal = async (seed) => {
  const { journeyId, response } = await continueFromReview(seed)
  expect(response).toEqual({
    redirect: `${pagePath(journeyId, 'notification-view')}?refused=1`
  })
  const h = stubH()
  await getHandler(journeyRequest(journeyId, { query: { refused: '1' } }), h)
  return h.captured.view.context.sections
    .flatMap((section) => section.cards)
    .filter(({ title }) => title.startsWith('Document '))
    .map(({ error }) => error)
}

useGerminalProductsSet()
useStubbedJourney(SET_ID, dispatchPages)

describe('germinal review refusal for document scans', () => {
  it('Should refuse Continue and mark the document card as holding an infected document when its scan was rejected', async () => {
    const errors = await documentCardErrorsAfterRefusal(
      completeNotificationHolding([
        scannedDocument('upload-1', REJECTED_FILENAME)
      ])
    )

    expect(errors).toEqual([documentsCopy.errors.someRejected])
  })

  it('Should refuse Continue and mark the document card as still being scanned when its scan is pending', async () => {
    const errors = await documentCardErrorsAfterRefusal(
      completeNotificationHolding([
        scannedDocument('upload-1', PENDING_FILENAME)
      ])
    )

    expect(errors).toEqual([documentsCopy.errors.someStillScanning])
  })

  it('Should mark every document card as holding an infected document when one scan was rejected and another is pending', async () => {
    const errors = await documentCardErrorsAfterRefusal(
      completeNotificationHolding([
        scannedDocument('upload-1', PENDING_FILENAME),
        scannedDocument('upload-2', REJECTED_FILENAME)
      ])
    )

    expect(errors).toEqual([
      documentsCopy.errors.someRejected,
      documentsCopy.errors.someRejected
    ])
  })
})
