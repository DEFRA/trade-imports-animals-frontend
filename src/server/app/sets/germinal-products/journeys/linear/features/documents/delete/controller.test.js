import { describe, expect, it } from 'vitest'

import { SET_ID } from '../../../../../set.js'
import { useGerminalProductsSet } from '../../../../../test-support.js'
import { pagePath } from '../../../../../../../shared/paths.js'
import {
  driveHandler,
  expectOneLogged,
  getHandlerOf,
  useStubbedJourney
} from '../../../../../../../engine/test-support.js'
import { dispatchPages } from '../../index.js'
import { REVIEW_SLUG } from '../../check-answers/page.js'
import { DOCUMENTS_REFUSAL } from '../contracts/documents-refusal.js'
import { removeActionFor } from '../contracts/remove-action.js'
import { documentsPage } from '../page.js'
import { documentsLineFields, storedDocument } from '../test-support.js'
import { copy } from './copy/copy.en.js'
import * as deleteDocument from './controller.js'

const get = getHandlerOf(deleteDocument)

const CERTIFICATE_FILE = 'certificate.pdf'

const documentsHref = (journeyId, query = '') =>
  `${pagePath(journeyId, documentsPage.slug)}${query}`

const driveGet = (stored, options = {}) =>
  driveHandler(get, {
    seed: { documents: [stored] },
    params: { uploadId: stored.uploadId },
    ...options
  })

const summaryTexts = (result) =>
  result.view.context.summaryRows.map(({ key, value }) => [
    key.text,
    value.text
  ])

useGerminalProductsSet()

describe('delete document page', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should show the document being deleted in four rows, in order, with no row actions', async () => {
    const stored = storedDocument({
      accompanyingDocumentReference: 'ITAHC-001',
      accompanyingDocumentType: 'ITAHC',
      accompanyingDocumentDateOfIssue: { day: '3', month: '4', year: '2026' },
      filename: CERTIFICATE_FILE
    })

    const result = await driveGet(stored)

    expect(result.view.context.pageTitle).toBe(copy.title)
    expect(summaryTexts(result)).toEqual([
      [copy.referenceLabel, 'ITAHC-001'],
      [copy.typeLabel, 'ITAHC (Intra Trade Animal Health Certificate)'],
      [copy.dateOfIssueLabel, '3/4/2026'],
      [copy.fileLabel, CERTIFICATE_FILE]
    ])
    for (const { actions } of result.view.context.summaryRows) {
      expect(actions).toBeUndefined()
    }
  })

  it('Should show Not applicable for a document saved with no date of issue', async () => {
    const stored = storedDocument({
      accompanyingDocumentDateOfIssue: null,
      filename: CERTIFICATE_FILE
    })

    const result = await driveGet(stored)

    expect(summaryTexts(result)[2]).toEqual([
      copy.dateOfIssueLabel,
      'Not applicable'
    ])
  })

  it('Should leave the journey strip off the page', async () => {
    const result = await driveGet(storedDocument())

    expect(result.view.context.journeyStrip).toBeNull()
  })

  it('Should post the remove action for the upload id to the documents page, so Yes, delete removes it', async () => {
    const stored = storedDocument()

    const result = await driveGet(stored)

    expect(result.view.context.removeAction).toBe(
      removeActionFor(stored.uploadId)
    )
    expect(result.view.context.formAction).toBe(documentsHref(result.journeyId))
  })

  it.each([
    ['the overview', 'overview'],
    ['a review Change link', REVIEW_SLUG]
  ])(
    'Should send Back and No, cancel to the documents page carrying the trail from %s',
    async (_origin, trailEntry) => {
      const result = await driveGet(storedDocument(), {
        query: { from: trailEntry }
      })
      const expectedHref = documentsHref(
        result.journeyId,
        `?from=${trailEntry}`
      )

      expect(result.view.context.backLink).toBe(expectedHref)
      expect(result.view.context.cancelHref).toBe(expectedHref)
      expect(result.view.context.formAction).toBe(expectedHref)
    }
  )

  it('Should show the documents page and log once for a document the notification does not hold', async () => {
    const result = await driveHandler(get, {
      seed: { documents: [storedDocument()] },
      params: { uploadId: 'up-deleted-in-another-tab' }
    })

    expect(result.response).toEqual({
      redirect: documentsHref(result.journeyId)
    })
    expectOneLogged(
      result.logger,
      documentsLineFields({
        level: 'info',
        message: 'Delete document page refused: upload not held by the journey',
        journeyId: result.journeyId,
        reason: DOCUMENTS_REFUSAL.uploadNotHeld,
        uploadId: 'up-deleted-in-another-tab'
      })
    )
  })
})
