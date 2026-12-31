import {
  completeGerminalNotification,
  germinalBovineLine,
  identifiedGerminalBovineLine,
  FIXTURE_TODAY,
  useGerminalProductsSet
} from '../../../../test-support.js'
import { SET_ID } from '../../../../set.js'
import { describe, expect, it } from 'vitest'

import {
  driveHandler,
  journeyRequest,
  stubH,
  useFixtureToday,
  useStubbedJourney
} from '../../../../../../engine/test-support.js'
import { store } from '../../../../../../engine/store.js'
import { records } from '../../../../../../engine/persistence/records.js'
import { formatMomentAsLongDay } from '../../../../../../lib/validate/index.js'
import { copy as sharedCopy } from '../../../../../../shared/copy.en.js'
import { pagePath } from '../../../../../../shared/paths.js'
import { dispatchPages } from '../index.js'
import { routes } from './controller.js'
import { isReviewRefused } from './refusal.js'
import { copy } from './copy/copy.en.js'

const getHandler = routes.find((route) => route.method === 'GET').handler

const reviewOf = (seed, options = {}) =>
  driveHandler(getHandler, { seed, ...options })

const submittedReviewOf = async (seed) => {
  const { journeyId } = await store.create()
  await store.seedAnswers(journeyId, seed)
  await store.submit(journeyId)
  const h = stubH()
  await getHandler(journeyRequest(journeyId), h)
  return { journeyId, view: h.captured.view }
}

const sectionNamed = ({ view }, heading) =>
  view.context.sections.find((section) => section.heading === heading)

const goodsOf = (result) =>
  sectionNamed(result, copy.sections.descriptionOfTheGoods)

const rowText = (row) => row.value.text

const changeLinkOf = (row) => row.actions?.items[0]

const actionPathsOf = (node, path = 'sections') => {
  if (Array.isArray(node)) {
    return node.flatMap((child, index) =>
      actionPathsOf(child, `${path}[${index}]`)
    )
  }
  if (node === null || typeof node !== 'object') {
    return []
  }
  return Object.entries(node).flatMap(([key, child]) =>
    key === 'actions'
      ? [`${path}.actions`]
      : actionPathsOf(child, `${path}.${key}`)
  )
}

const errorTextsOf = ({ view }) =>
  view.context.errorSummary?.errorList.map(({ text }) => text) ?? []

useGerminalProductsSet()
useFixtureToday(FIXTURE_TODAY)
useStubbedJourney(SET_ID, dispatchPages)

describe('germinal review Commodity details card', () => {
  it('Should open the goods section with a Commodity details card that has no header Change link', async () => {
    const result = await reviewOf(
      completeGerminalNotification([identifiedGerminalBovineLine])
    )

    const [first] = goodsOf(result).cards
    expect(first.title).toBe(copy.cards.commodityDetails)
    expect(first.actions).toBeUndefined()
  })

  it('Should show the chosen temperature with its own Change link to Commodity details', async () => {
    const result = await reviewOf({
      ...completeGerminalNotification([identifiedGerminalBovineLine]),
      temperature: 'chilled'
    })

    const [temperatureRow] = goodsOf(result).cards[0].rows
    expect(temperatureRow.key.text).toBe('Temperature')
    expect(rowText(temperatureRow)).toBe('Chilled')
    expect(changeLinkOf(temperatureRow).href).toContain('/consignment-details')
  })

  it('Should carry no actions on any card, row, species block or card header once submitted, where a draft carries them', async () => {
    const seed = {
      ...completeGerminalNotification([identifiedGerminalBovineLine]),
      temperature: 'chilled'
    }
    const submitted = await submittedReviewOf(seed)
    const draft = await reviewOf(seed)

    expect(actionPathsOf(submitted.view.context.sections)).toEqual([])
    expect(actionPathsOf(draft.view.context.sections)).not.toEqual([])
  })
})

describe('germinal review species block', () => {
  const blockOf = async (line) => {
    const result = await reviewOf(completeGerminalNotification([line]))
    return goodsOf(result).cards[1].speciesBlocks[0]
  }

  it('Should read back the weight in kilograms, the quantity and the number of packages', async () => {
    const block = await blockOf(identifiedGerminalBovineLine)

    expect(block.rows.map(({ key, value }) => [key.text, value.text])).toEqual([
      ['Total gross weight', '12.5 kg'],
      ['Quantity (unit/pieces)', '12'],
      ['Number of packages', '3']
    ])
  })

  it('Should list every identifier field in page order, with Not applicable for an empty one', async () => {
    const block = await blockOf(identifiedGerminalBovineLine)

    expect(
      block.identificationDetails.rows.map(({ key, value }) => [
        key.text,
        value.text
      ])
    ).toEqual([
      ['Donor name/ID', 'Donor 7'],
      ['Collection date', '27/3/2026'],
      ['Production date', 'Not applicable'],
      ['Identification number/mark', 'Not applicable']
    ])
  })

  it('Should carry one Change link to the identification page for the whole identification list and none on its rows', async () => {
    const block = await blockOf(identifiedGerminalBovineLine)

    expect(block.identificationDetails.actions.items).toHaveLength(1)
    expect(block.identificationDetails.actions.items[0].href).toContain(
      '/commodities/identification'
    )
    expect(
      block.identificationDetails.rows.every(({ actions }) => !actions)
    ).toBe(true)
  })
})

describe('germinal review consignment addresses card', () => {
  it('Should show the five parties and nothing else', async () => {
    const result = await reviewOf(
      completeGerminalNotification([identifiedGerminalBovineLine])
    )

    const addresses = sectionNamed(result, copy.sections.addresses).cards[0]
    expect(addresses.rows.map(({ key }) => key.text)).toEqual([
      'Place of origin',
      'Consignor',
      'Consignee',
      'Importer',
      'Place of destination'
    ])
  })
})

describe('germinal review species errors', () => {
  it('Should name a species with no quantity and link to its block', async () => {
    const result = await reviewOf(
      completeGerminalNotification([germinalBovineLine])
    )

    expect(errorTextsOf(result)).toContain('Enter the quantity for bos taurus')
    expect(
      result.view.context.errorSummary.errorList.find(
        ({ text }) => text === 'Enter the quantity for bos taurus'
      ).href
    ).toBe('#species-block-0')
  })

  it('Should name the only species when it has a quantity and no identifier', async () => {
    const result = await reviewOf(
      completeGerminalNotification([{ ...germinalBovineLine, quantity: '4' }])
    )

    const entry = result.view.context.errorSummary.errorList.find(
      ({ text }) => text === 'Enter at least 1 animal identifier for bos taurus'
    )
    expect(entry.href).toBe('#species-block-0')
  })

  it('Should list Complete commodity details beside the species entry when the only species lacks an identifier', async () => {
    const result = await reviewOf(
      completeGerminalNotification([
        { ...germinalBovineLine, quantity: '4', totalGrossWeight: '5' }
      ])
    )

    expect(errorTextsOf(result)).toEqual([
      'Enter at least 1 animal identifier for bos taurus',
      'Complete commodity details'
    ])
  })

  it('Should name only the species that lacks an identifier when several are selected', async () => {
    const result = await reviewOf(
      completeGerminalNotification([
        identifiedGerminalBovineLine,
        {
          ...germinalBovineLine,
          speciesLatinName: 'Bubalus bubalis',
          quantity: '4'
        }
      ])
    )

    const identifierMessages = errorTextsOf(result).filter((text) =>
      text.startsWith('Enter at least 1 animal identifier')
    )
    expect(identifierMessages).toEqual([
      'Enter at least 1 animal identifier for bubalus bubalis'
    ])
    expect(
      result.view.context.errorSummary.errorList.find(({ text }) =>
        text.includes('bubalus')
      ).href
    ).toBe('#species-block-1')
  })

  it('Should show nothing unfinished when every species has a quantity and an identifier', async () => {
    const result = await reviewOf(
      completeGerminalNotification([identifiedGerminalBovineLine])
    )

    expect(errorTextsOf(result)).toEqual([])
  })
})

describe('germinal review refusal', () => {
  const refusedFor = async (seed) =>
    (await driveHandler((request, h) => isReviewRefused(request, h), { seed }))
      .response

  it('Should refuse Continue while a species lacks an identifier', async () => {
    expect(
      await refusedFor(
        completeGerminalNotification([{ ...germinalBovineLine, quantity: '4' }])
      )
    ).toBe(true)
  })

  it('Should not refuse Continue once every species has an identifier and every task is complete', async () => {
    expect(
      await refusedFor(
        completeGerminalNotification([identifiedGerminalBovineLine])
      )
    ).toBe(false)
  })
})

describe('germinal review additional details card', () => {
  const additionalDetailsOf = (result) => goodsOf(result).cards.at(-1)

  it('Should end the goods section with an Additional details card holding one Certified for row reading Germinal products and no Change link', async () => {
    const result = await reviewOf(
      completeGerminalNotification([identifiedGerminalBovineLine])
    )

    const card = additionalDetailsOf(result)
    expect(card.title).toBe('Additional details')
    expect(card.actions).toBeUndefined()
    expect(card.rows.map(({ key }) => key.text)).toEqual(['Certified for'])
    expect(rowText(card.rows[0])).toBe('Germinal products')
    expect(changeLinkOf(card.rows[0])).toBeUndefined()
  })

  it('Should carry the same card with no Change link once the notification is submitted', async () => {
    const submitted = await submittedReviewOf(
      completeGerminalNotification([identifiedGerminalBovineLine])
    )

    const card = goodsOf(submitted).cards.at(-1)
    expect(rowText(card.rows[0])).toBe('Germinal products')
    expect(card.actions).toBeUndefined()
    expect(changeLinkOf(card.rows[0])).toBeUndefined()
  })
})

describe('germinal review transport and documents sections', () => {
  it('Should list Arrival details and Transport details in section 3, with no Transit countries group for an air journey', async () => {
    const result = await reviewOf(
      completeGerminalNotification([identifiedGerminalBovineLine])
    )

    const section = sectionNamed(result, copy.sections.transportAndArrival)
    expect(section.cards.map(({ title }) => title)).toEqual([
      'Arrival details',
      'Transport details'
    ])
    expect(section.cards[0].groups).toEqual([])
  })

  it('Should add a Transit countries group to Arrival details for a road journey', async () => {
    const result = await reviewOf({
      ...completeGerminalNotification([identifiedGerminalBovineLine]),
      meansOfTransport: 'ROAD_VEHICLE',
      transitedCountries: ['FR']
    })

    const section = sectionNamed(result, copy.sections.transportAndArrival)
    expect(section.cards[0].groups.map(({ heading }) => heading)).toEqual([
      'Transit countries'
    ])
  })

  it('Should list one card per uploaded document in section 4', async () => {
    const result = await reviewOf({
      ...completeGerminalNotification([identifiedGerminalBovineLine]),
      documents: [
        {
          accompanyingDocumentReference: 'ITAHC-001',
          accompanyingDocumentType: 'ITAHC',
          accompanyingDocumentDateOfIssue: {
            day: '1',
            month: '12',
            year: '2026'
          },
          filename: 'certificate.pdf'
        }
      ]
    })

    const section = sectionNamed(result, copy.sections.documents)
    expect(section.cards.map(({ title }) => title)).toEqual(['Document 1'])
  })
})

describe('germinal review unfinished transport card', () => {
  it('Should name the Arrival details card in the error summary, linked to that card, when its answers are missing', async () => {
    const { portOfEntry, meansOfTransport, ...unfinished } =
      completeGerminalNotification([identifiedGerminalBovineLine])

    const result = await reviewOf(unfinished)

    const section = sectionNamed(result, copy.sections.transportAndArrival)
    const entry = result.view.context.errorSummary.errorList.find(
      ({ text }) => text === copy.errors.cards.arrivalDetails
    )
    expect(entry.href).toBe(`#${section.cards[0].anchor}`)
  })
})

describe('germinal review document card Change link', () => {
  const uploadedDocument = {
    accompanyingDocumentReference: 'ITAHC-001',
    accompanyingDocumentType: 'ITAHC',
    accompanyingDocumentDateOfIssue: { day: '1', month: '12', year: '2026' },
    filename: 'certificate.pdf'
  }

  it('Should link the Document 1 card to the Upload documents page on a draft', async () => {
    const result = await reviewOf({
      ...completeGerminalNotification([identifiedGerminalBovineLine]),
      documents: [uploadedDocument]
    })

    const [card] = sectionNamed(result, copy.sections.documents).cards
    expect(changeLinkOf(card).href).toContain('/accompanying-documents')
  })

  it('Should carry no Change link on the Document 1 card once the notification is submitted', async () => {
    const submitted = await submittedReviewOf({
      ...completeGerminalNotification([identifiedGerminalBovineLine]),
      documents: [uploadedDocument]
    })

    const [card] = sectionNamed(submitted, copy.sections.documents).cards
    expect(card.actions).toBeUndefined()
  })
})

describe('germinal review of a submitted notification', () => {
  const submittedReview = async () => {
    const { journeyId, view } = await submittedReviewOf(
      completeGerminalNotification([identifiedGerminalBovineLine])
    )
    return { journeyId, context: view.context }
  }

  it('Should title the page and head it with the notification reference', async () => {
    const { journeyId, context } = await submittedReview()

    expect(context.pageTitle).toBe(journeyId)
    expect(context.heading).toBe(journeyId)
    expect(context.journeyStrip).toBeNull()
  })

  it('Should offer Amend and Delete as links to the germinal pages and Copy as new as a form of its own', async () => {
    const { journeyId, context } = await submittedReview()

    expect(context.viewHeader.actions).toEqual({
      amend: {
        text: 'Amend this notification',
        href: pagePath(journeyId, 'amend')
      },
      copy: expect.objectContaining({
        text: 'Copy as new',
        postAction: pagePath(journeyId, 'copy')
      }),
      delete: expect.objectContaining({
        href: pagePath(journeyId, 'delete')
      })
    })
  })

  it('Should head a submitted notification with the Submitted status and the date it was submitted', async () => {
    const { journeyId, context } = await submittedReview()
    const { submittedAt } = await records.load({ journeyId })

    expect(context.viewHeader.status.text).toBe(
      sharedCopy.journeyStrip.submitted
    )
    expect(context.viewHeader.dateLine).toBe(
      copy.viewHeader.dateSubmitted(
        formatMomentAsLongDay(new Date(submittedAt))
      )
    )
  })

  it('Should keep Review your notification as the title and heading of a draft, with no header', async () => {
    const draft = await reviewOf(
      completeGerminalNotification([identifiedGerminalBovineLine])
    )

    expect(draft.view.context.pageTitle).toBe('Review your notification')
    expect(draft.view.context.heading).toBe('Review your notification')
    expect(draft.view.context.viewHeader).toBeNull()
  })
})
