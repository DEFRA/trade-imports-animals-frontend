import { SET_BASE, SET_ID } from '../../../../set.js'
import { describe, expect, it } from 'vitest'

import { trimmedTextOf } from '../../../../../../../common/test-helpers/document-of.js'
import {
  journeyRequest,
  stubH,
  useStubbedJourney
} from '../../../../../../engine/test-support.js'
import { store } from '../../../../../../engine/store.js'
import {
  elementsUnderHeading,
  headingsOf,
  outstandingItemsOf,
  renderConfirmation
} from './test-support.js'
import { useGerminalProductsSet } from '../../../../test-support.js'
import { dispatchPages } from '../index.js'
import { routes } from './controller.js'
import { copy } from './copy/copy.en.js'

const getHandler = routes.find((route) => route.method === 'GET').handler

const submittedConfirmation = async (answers = {}) => {
  const { journeyId } = await store.create()
  await store.seedAnswers(journeyId, answers)
  await store.submit(journeyId)
  const h = stubH()
  await getHandler(journeyRequest(journeyId), h)
  return renderConfirmation(h.captured.view.context)
}

useGerminalProductsSet()
useStubbedJourney(SET_ID, dispatchPages)

describe('germinal confirmation', () => {
  it('Should show exactly the two transport paragraphs, with no list, then How to view or amend this notification', async () => {
    const document = await submittedConfirmation()

    expect(elementsUnderHeading(document, copy.transporting.heading)).toEqual(
      copy.transporting.paragraphs.map((paragraph) => ['P', paragraph])
    )
    const headings = headingsOf(document)
    expect(headings[headings.indexOf(copy.transporting.heading) + 1]).toBe(
      copy.viewOrAmend.heading
    )
  })

  it('Should open with the outstanding heading and the ITAHC reminder when no document of that type is uploaded', async () => {
    const document = await submittedConfirmation()

    expect(headingsOf(document)[0]).toBe(copy.outstanding.heading)
    expect(outstandingItemsOf(document)).toEqual([copy.outstanding.documents])
    expect(elementsUnderHeading(document, copy.outstanding.heading)).toEqual([
      ['P', copy.outstanding.intro],
      ['UL', [copy.outstanding.documents]]
    ])
  })

  it('Should still remind the trader to upload the ITAHC when only a veterinary health certificate is stored', async () => {
    const document = await submittedConfirmation({
      documents: [{ accompanyingDocumentType: 'VETERINARY_HEALTH_CERTIFICATE' }]
    })

    expect(outstandingItemsOf(document)).toEqual([copy.outstanding.documents])
  })

  it('Should open on Transporting the consignment with nothing outstanding once an ITAHC is uploaded', async () => {
    const document = await submittedConfirmation({
      documents: [{ accompanyingDocumentType: 'ITAHC' }]
    })

    expect(headingsOf(document)[0]).toBe(copy.transporting.heading)
    expect(outstandingItemsOf(document)).toEqual([])
  })

  it('Should link Return to your dashboard to the germinal products notification list', async () => {
    const document = await submittedConfirmation()
    const link = [...document.querySelectorAll('main a')].find(
      (element) => trimmedTextOf(element) === copy.viewOrAmend.dashboardLink
    )

    expect(link.getAttribute('href')).toBe(SET_BASE)
  })

  it('Should send an unsubmitted notification back to the declaration', async () => {
    const { journeyId } = await store.create()
    const h = stubH()

    const response = await getHandler(journeyRequest(journeyId), h)

    expect(response.redirect).toContain('/declaration')
  })
})
