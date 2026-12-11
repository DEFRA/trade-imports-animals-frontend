import { REVIEW_SLUG } from '../../check-answers/page.js'
import { ecsLine } from '../../../../../../../../common/test-helpers/ecs-log-lines.js'
import { journeyEventFields } from '../../../../../../../../common/helpers/logging/log-fields.js'
import { messageNaming } from '../../../../../../../../common/helpers/logging/message-naming.js'
import { SET_ID } from '../../../../../set.js'
import { describe, expect, it } from 'vitest'

import {
  addressBookAnswering,
  addressBookPage
} from '../../../../../../../engine/address-book-test-support.js'
import {
  authenticatedCredentials,
  driveHandler,
  entriesWithMessageStarting,
  expectOneLogged,
  resetMocksAndConfigAfterTests,
  refusingSaves,
  reviewChangeLinkQuery,
  expectNoRefusalLogged,
  loggedBackendRefusal,
  useStubbedJourney,
  withFlowOnlyAnswers
} from '../../../../../../../engine/test-support.js'
import { flowOnlyAnswersCookie } from '../../../../../../../engine/persistence/session.js'
import {
  HTTP_STATUS_BAD_REQUEST,
  HTTP_STATUS_INTERNAL_SERVER_ERROR
} from '../../../../../../../lib/http-status.js'
import { hubPath, pagePath } from '../../../../../../../shared/paths.js'
import { withTrail } from '../../../../../../../shared/kit.js'
import {
  COMMERCIAL,
  PRIVATE,
  parties
} from '../../../../../../../services/transporters/index.js'
import { dispatchPages } from '../../index.js'
import { transporterAddPage } from '../page.js'
import {
  itSendsBackToWhereTheTraderCameFrom,
  itSendsBackToWhereTheTraderCameFromOnRefusal
} from '../../../../../../../engine/back-link-test-support.js'
import {
  expectRecoverableSaveFailureKeepingValues,
  forgetAddedTransportersAroundEachTest,
  seedOrganisationTransporter
} from '../test-support.js'
import {
  JUST_ADDED_TRANSPORTER_NAME,
  TRANSPORTER_ADD_IN_PROGRESS,
  TRANSPORTER_TYPE_CHOSEN,
  TRANSPORTER_TYPE_RESTART
} from '../transporter-add-session.js'
import { copy } from '../copy/copy.en.js'
import { haulierWire } from '../../../../../../../services/transporters/test-support.js'

import { TRANSPORTERS_A_PAGE } from './page-size.js'
import { transporterAnswer } from './transporter-record.js'
import * as transporters from './transporters.controller.js'
import { REMOVE_ACTION } from './transporters.controller.js'

const GARCIA_ID = 'garcia-livestock-transport'
const GARCIA_NAME = 'García Livestock Transport SL'
const ABERDEEN_ID = 'aberdeen-livestock'
const ABERDEEN_NAME = 'Aberdeen Livestock Ltd'
const ROMANIAN_ID = 'romanian-agri-exports'
const NOT_ON_THE_LIST = 'not-a-transporter'
const SAVE_TRANSPORTER_OPERATION = 'save the transporter'
const TRANSPORTER_FIELD_HREF = '#transporter'

const handlerFor = (method) =>
  transporters.routes.find((route) => route.method === method).handler

const getHandler = handlerFor('GET')
const postHandler = handlerFor('POST')

const rowFor = (context, id) =>
  context.transporterRows.find((row) => row.id === id)

const checkedRowIdsOf = (context) =>
  context.transporterRows.filter((row) => row.checked).map((row) => row.id)

describe('/transporters', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should offer both kinds of transporter on the one list, each row saying which it is', async () => {
    const result = await driveHandler(getHandler)

    const garcia = rowFor(result.view.context, GARCIA_ID)
    const aberdeen = rowFor(result.view.context, ABERDEEN_ID)
    expect(garcia.name).toBe(GARCIA_NAME)
    expect(garcia.type).toBe(COMMERCIAL)
    expect(garcia.approvalNumberText).toBe('ES-T2-45001294')
    expect(aberdeen.name).toBe(ABERDEEN_NAME)
    expect(aberdeen.type).toBe(PRIVATE)
  })

  it("Should hand each row's details link this list's own path as its return, for the INS address book to resolve", async () => {
    const result = await driveHandler(getHandler)

    const detailsCellHtml =
      result.view.context.transporterTableRows[0].at(-1).html
    const [, href] = detailsCellHtml.match(/href="([^"]+)"/)

    expect(
      new URL(href.replaceAll('&amp;', '&')).searchParams.get('return')
    ).toBe(`${hubPath(result.journeyId)}/transporters`)
  })

  it('Should give every row a column for each fact the list shows', async () => {
    const result = await driveHandler(getHandler)

    const garcia = rowFor(result.view.context, GARCIA_ID)
    expect(garcia.addressText).toBe(
      '43 East Hague Extension, Delectus sitodio p. Laborum Odio tempor, Quasoccaecat ut ear, 30055, Switzerland'
    )
    expect(rowFor(result.view.context, ABERDEEN_ID).approvalNumberText).toBe(
      'Not applicable'
    )
  })

  it('Should tag an approved transporter green and a newly added one magenta', async () => {
    const result = await driveHandler(getHandler)

    expect(rowFor(result.view.context, GARCIA_ID).status).toEqual({
      text: 'Approved',
      classes: 'govuk-tag--green'
    })
    expect(rowFor(result.view.context, ROMANIAN_ID).status).toEqual({
      text: 'New',
      classes: 'govuk-tag--magenta'
    })
  })

  it('Should give the first row the field id and every other row a unique one', async () => {
    const result = await driveHandler(getHandler)

    const prefixes = result.view.context.transporterRows.map(
      (row) => row.idPrefix
    )
    expect(prefixes[0]).toBe('transporter')
    expect(new Set(prefixes).size).toBe(prefixes.length)
  })

  it('Should leave every transporter unchecked before one is picked', async () => {
    const result = await driveHandler(getHandler)

    expect(
      result.view.context.transporterRows.every((row) => !row.checked)
    ).toBe(true)
  })

  it('Should re-check the commercial transporter already on the notification', async () => {
    const result = await driveHandler(getHandler, {
      query: { page: '1' },
      seed: {
        transporterType: COMMERCIAL,
        commercialTransporter: { id: GARCIA_ID, name: GARCIA_NAME }
      }
    })

    expect(rowFor(result.view.context, GARCIA_ID).checked).toBe(true)
  })

  it('Should re-check the private transporter already on the notification', async () => {
    const result = await driveHandler(getHandler, {
      query: { page: '1' },
      seed: {
        transporterType: PRIVATE,
        privateTransporter: { id: ABERDEEN_ID, name: ABERDEEN_NAME }
      }
    })

    expect(rowFor(result.view.context, ABERDEEN_ID).checked).toBe(true)
  })

  it('Should reject a transporter that is not on the list', async () => {
    const result = await driveHandler(postHandler, {
      payload: { transporter: NOT_ON_THE_LIST }
    })

    expect(result.view.context.errors.transporter).toBeTruthy()
    expect(result.view.context.errorSummary.errorList).toHaveLength(1)
    expect(result.after.transporterType).toBeUndefined()
    expectNoRefusalLogged(result.logger)
  })

  it('Should save the type off the record when a commercial transporter is picked', async () => {
    const result = await driveHandler(postHandler, {
      payload: { action: 'save', transporter: GARCIA_ID }
    })

    expect(result.after.transporterType).toBe(COMMERCIAL)
    expect(result.after.commercialTransporter.name).toBe(GARCIA_NAME)
    expect(result.after.commercialTransporter.approvalNumber).toBe(
      'ES-T2-45001294'
    )
    expect(result.response.redirect).toBeTruthy()
  })

  it('Should save the type off the record when a private transporter is picked', async () => {
    const result = await driveHandler(postHandler, {
      payload: { action: 'save', transporter: ABERDEEN_ID }
    })

    expect(result.after.transporterType).toBe(PRIVATE)
    expect(result.after.privateTransporter.name).toBe(ABERDEEN_NAME)
    expect(result.response.redirect).toBeTruthy()
  })

  it('Should save the transporter whose id is submitted with surrounding space', async () => {
    const result = await driveHandler(postHandler, {
      payload: { action: 'save', transporter: `  ${GARCIA_ID}  ` }
    })

    expect(result.after.transporterType).toBe(COMMERCIAL)
    expect(result.after.commercialTransporter.name).toBe(GARCIA_NAME)
    expect(result.response.redirect).toBeTruthy()
  })

  it('Should refuse to save when no transporter is picked', async () => {
    const result = await driveHandler(postHandler, { payload: {} })

    expect(result.view.context.errors.transporter).toBeTruthy()
    expect(result.view.context.errorSummary.errorList).toHaveLength(1)
    expect(result.after.transporterType).toBeUndefined()
    expectNoRefusalLogged(result.logger)
  })

  it('Should re-render the list at 500 with the pick kept after a recoverable save failure', async () => {
    const { response } = await driveHandler(postHandler, {
      payload: { transporter: GARCIA_ID },
      startingFrom: [
        refusingSaves(loggedBackendRefusal(SAVE_TRANSPORTER_OPERATION))
      ]
    })

    expectRecoverableSaveFailureKeepingValues(response, [GARCIA_ID], {
      keptIn: checkedRowIdsOf
    })
  })

  it('Should keep the search term in the box and narrow the list to it after a recoverable save failure', async () => {
    const { response } = await driveHandler(postHandler, {
      payload: {
        action: 'save',
        search: 'aberdeen',
        transporter: ABERDEEN_ID
      },
      startingFrom: [
        refusingSaves(loggedBackendRefusal(SAVE_TRANSPORTER_OPERATION))
      ]
    })

    expect(response.statusCode).toBe(HTTP_STATUS_INTERNAL_SERVER_ERROR)
    expect(response.context.query).toBe('aberdeen')
    expect(response.context.transporterRows.map((row) => row.id)).toEqual([
      ABERDEEN_ID
    ])
  })
})

describe('/transporters — Save and return to overview', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should refuse to save and save nothing when no transporter is picked', async () => {
    const result = await driveHandler(postHandler, {
      payload: { exit: 'hub' }
    })

    expect(result.response.redirect).toBeUndefined()
    expect(result.view.context.errors.transporter).toBeTruthy()
    expect(result.after).toEqual(result.before)
  })

  it('Should refuse a transporter that is not on the list and save nothing', async () => {
    const result = await driveHandler(postHandler, {
      payload: { transporter: NOT_ON_THE_LIST, exit: 'hub' }
    })

    expect(result.response.redirect).toBeUndefined()
    expect(result.view.context.errors.transporter).toBeTruthy()
    expect(result.after).toEqual(result.before)
  })

  it('Should save the chosen transporter and go to the overview', async () => {
    const result = await driveHandler(postHandler, {
      payload: { exit: 'hub', transporter: GARCIA_ID }
    })

    expect(result.response).toEqual({ redirect: hubPath(result.journeyId) })
    expect(result.after.transporterType).toBe(COMMERCIAL)
    expect(result.after.commercialTransporter.name).toBe(GARCIA_NAME)
  })
})

describe('/transporters — searching the list', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should filter the list to the transporters matching the search', async () => {
    const result = await driveHandler(postHandler, {
      payload: { action: 'search', search: 'aberdeen' }
    })

    expect(result.view.context.transporterRows.map((row) => row.id)).toEqual([
      ABERDEEN_ID
    ])
    expect(result.view.context.query).toBe('aberdeen')
    expect(result.response.redirect).toBeFalsy()
  })

  it('Should commit nothing when the list is searched', async () => {
    const result = await driveHandler(postHandler, {
      payload: { action: 'search', search: 'aberdeen', transporter: GARCIA_ID }
    })

    expect(result.after.transporterType).toBeUndefined()
    expect(result.after.privateTransporter).toBeUndefined()
  })

  it('Should keep the row the trader had picked checked when the search leaves it on the list', async () => {
    const result = await driveHandler(postHandler, {
      payload: { action: 'search', search: 'garcia', transporter: GARCIA_ID }
    })

    expect(rowFor(result.view.context, GARCIA_ID).checked).toBe(true)
  })

  it('Should keep the pick when the search that filtered its row off is cleared', async () => {
    const result = await driveHandler(postHandler, {
      payload: { action: 'search', search: '', selected: GARCIA_ID }
    })

    expect(rowFor(result.view.context, GARCIA_ID).checked).toBe(true)
    expect(result.view.context.selectedId).toBe(GARCIA_ID)
  })

  it('Should re-check the transporter already on the notification when the list is searched', async () => {
    const result = await driveHandler(postHandler, {
      seed: {
        transporterType: COMMERCIAL,
        commercialTransporter: { id: GARCIA_ID, name: GARCIA_NAME }
      },
      payload: { action: 'search', search: 'garcia' }
    })

    expect(rowFor(result.view.context, GARCIA_ID).checked).toBe(true)
  })

  it('Should give the first matching row the field id', async () => {
    const result = await driveHandler(postHandler, {
      payload: { action: 'search', search: 'aberdeen' }
    })

    expect(result.view.context.transporterRows[0].idPrefix).toBe('transporter')
  })

  it('Should leave no rows when nothing matches the search', async () => {
    const result = await driveHandler(postHandler, {
      payload: { action: 'search', search: 'no such transporter' }
    })

    expect(result.view.context.transporterRows).toEqual([])
  })

  it('Should survive a repeated search key rather than throwing', async () => {
    const result = await driveHandler(postHandler, {
      payload: { action: 'search', search: ['aberdeen', 'garcia'] }
    })

    expect(typeof result.view.context.query).toBe('string')
    expect(result.view.context.transporterRows).toEqual([])
  })

  it('Should keep the search term in the box and narrow the list to it when the pick fails validation', async () => {
    const result = await driveHandler(postHandler, {
      payload: { search: 'aberdeen', transporter: NOT_ON_THE_LIST }
    })

    expect(result.view.context.errors.transporter).toBeTruthy()
    expect(result.view.context.query).toBe('aberdeen')
    expect(result.view.context.transporterRows.map((row) => row.id)).toEqual([
      ABERDEEN_ID
    ])
  })

  it('Should point the error summary at the search box when nothing matched', async () => {
    const result = await driveHandler(postHandler, {
      payload: {
        action: 'save',
        search: 'no such transporter',
        transporter: NOT_ON_THE_LIST
      }
    })

    expect(result.view.context.errorSummary.errorList[0].href).toBe('#search')
  })

  it('Should point the error summary at the first row when the list still has one', async () => {
    const result = await driveHandler(postHandler, {
      payload: {
        action: 'save',
        search: 'aberdeen',
        transporter: NOT_ON_THE_LIST
      }
    })

    expect(result.view.context.errorSummary.errorList[0].href).toBe(
      TRANSPORTER_FIELD_HREF
    )
  })

  it('Should refuse a no-JS save of a transporter not on the list when the search matches nothing, show no rows and link the summary to the search box', async () => {
    const result = await driveHandler(postHandler, {
      payload: { search: 'zzz', transporter: NOT_ON_THE_LIST }
    })

    expect(result.response.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
    expect(result.view.context.transporterRows).toEqual([])
    expect(result.view.context.errorSummary.errorList[0].href).toBe('#search')
  })

  it('Should refuse a no-JS save of a transporter not on the list when the search matches one row, show only that row and link the summary to the transporters', async () => {
    const result = await driveHandler(postHandler, {
      payload: { search: 'aberdeen', transporter: NOT_ON_THE_LIST }
    })

    expect(result.response.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
    expect(result.view.context.transporterRows.map((row) => row.id)).toEqual([
      ABERDEEN_ID
    ])
    expect(result.view.context.errorSummary.errorList[0].href).toBe(
      TRANSPORTER_FIELD_HREF
    )
  })

  it('Should show every transporter, with an empty search box, when eight or fewer can be chosen', async () => {
    const result = await driveHandler(getHandler)

    expect(result.view.context.query).toBe('')
    expect(idsOf(result.view.context)).toEqual(
      parties().map((party) => party.id)
    )
    expect(result.view.context.pagination).toBeNull()
  })
})

describe('/transporters with a transporter the organisation added', () => {
  const ORG = authenticatedCredentials.organisationId
  const ANOTHER_ORG = '5900002'
  useStubbedJourney(SET_ID, dispatchPages)
  forgetAddedTransportersAroundEachTest()

  it('Should show it at the top of the list, typed and tagged like any other row', async () => {
    const kept = await seedOrganisationTransporter(ORG, haulierWire())

    const result = await driveHandler(getHandler)

    const [first] = result.view.context.transporterRows
    expect(first.id).toBe(kept.id)
    expect(first.name).toBe(haulierWire().name)
    expect(first.type).toBe(PRIVATE)
    expect(first.status).toEqual({ text: 'New', classes: 'govuk-tag--magenta' })
    expect(first.approvalNumberText).toBe('Not applicable')
  })

  it('Should leave the shipped list behind it', async () => {
    await seedOrganisationTransporter(ORG, haulierWire())

    const result = await driveHandler(getHandler)

    expect(rowFor(result.view.context, GARCIA_ID).name).toBe(GARCIA_NAME)
    expect(rowFor(result.view.context, ABERDEEN_ID).name).toBe(ABERDEEN_NAME)
  })

  it('Should accept a pick of it and save it the way it saves any private transporter', async () => {
    const kept = await seedOrganisationTransporter(ORG, haulierWire())

    const result = await driveHandler(postHandler, {
      payload: { action: 'save', transporter: kept.id }
    })

    expect(result.view).toBeUndefined()
    expect(result.after.transporterType).toBe(PRIVATE)
    expect(result.after.privateTransporter.name).toBe(haulierWire().name)
    expect(result.after.privateTransporter.address.townOrCity).toBe('Calais')
    expect(result.response.redirect).toBeTruthy()
  })

  it('Should re-check it on a notification that already names it', async () => {
    const kept = await seedOrganisationTransporter(ORG, haulierWire())

    const result = await driveHandler(getHandler, {
      query: { page: '1' },
      seed: {
        transporterType: PRIVATE,
        privateTransporter: { id: kept.id, name: haulierWire().name }
      }
    })

    expect(rowFor(result.view.context, kept.id).checked).toBe(true)
  })

  it('Should find it by name when the list is searched', async () => {
    const kept = await seedOrganisationTransporter(ORG, haulierWire())

    const result = await driveHandler(postHandler, {
      payload: { action: 'search', search: 'dupont' }
    })

    expect(result.view.context.transporterRows.map((row) => row.id)).toEqual([
      kept.id
    ])
  })

  it('Should refuse a pick of a transporter another organisation added', async () => {
    const kept = await seedOrganisationTransporter(ANOTHER_ORG, haulierWire())

    const result = await driveHandler(postHandler, {
      payload: { action: 'save', transporter: kept.id }
    })

    expect(result.view.context.errors.transporter).toBeTruthy()
    expect(result.after.transporterType).toBeUndefined()
    expect(rowFor(result.view.context, kept.id)).toBeUndefined()
  })

  it('Should keep another organisation’s transporter off the list entirely', async () => {
    const kept = await seedOrganisationTransporter(ANOTHER_ORG, haulierWire())

    const result = await driveHandler(getHandler)

    expect(rowFor(result.view.context, kept.id)).toBeUndefined()
    expect(
      result.view.context.transporterRows.some(
        (row) => row.name === haulierWire().name
      )
    ).toBe(false)
    expect(result.view.context.transporterRows).toHaveLength(parties().length)
  })
})

const ADDED_COUNT = 12
const SEARCH_MATCHING_ADDED = 'hill haulage'

const seedAddedTransporters = async (count) => {
  for (let index = 1; index <= count; index += 1) {
    await seedOrganisationTransporter(
      authenticatedCredentials.organisationId,
      haulierWire({ name: `Hill Haulage ${index}` })
    )
  }
}

const idsOf = (context) => context.transporterRows.map((row) => row.id)

const idsOfPages = async (pageCount) => {
  const pages = []
  for (let page = 1; page <= pageCount; page += 1) {
    const { view } = await driveHandler(getHandler, {
      query: { page: String(page) }
    })
    pages.push(idsOf(view.context))
  }
  return pages
}

const pagingLogsOf = (logger) =>
  logger.entries.filter(({ message }) =>
    message.startsWith('Transporter list page')
  )

describe('/transporters — paging the list', () => {
  useStubbedJourney(SET_ID, dispatchPages)
  forgetAddedTransportersAroundEachTest()

  it('Should show the first eight transporters with a Next link when more than eight can be chosen', async () => {
    await seedAddedTransporters(ADDED_COUNT)

    const result = await driveHandler(getHandler)

    const { pagination, page } = result.view.context
    expect(result.view.context.transporterRows).toHaveLength(
      TRANSPORTERS_A_PAGE
    )
    expect(pagination.previous).toBeUndefined()
    expect(pagination.next.text).toBe('Next')
    expect(page).toBe(1)
  })

  it('Should show every transporter across the pages, eight a page and none of them twice', async () => {
    await seedAddedTransporters(ADDED_COUNT)

    const total = parties().length + ADDED_COUNT
    const pageCount = Math.ceil(total / TRANSPORTERS_A_PAGE)

    const pages = await idsOfPages(pageCount)
    const pastTheLast = await driveHandler(getHandler, {
      query: { page: String(pageCount) }
    })

    expect(pages.slice(0, -1).map((ids) => ids.length)).toEqual(
      Array(pageCount - 1).fill(TRANSPORTERS_A_PAGE)
    )
    expect(pages.at(-1)).toHaveLength(
      total - (pageCount - 1) * TRANSPORTERS_A_PAGE
    )
    expect(pages.flat()).toHaveLength(total)
    expect(new Set(pages.flat()).size).toBe(total)
    expect(pastTheLast.view.context.pagination.next).toBeUndefined()
  })

  it('Should show every transporter matching a search and no paging when eight or fewer match', async () => {
    const result = await driveHandler(getHandler, {
      query: { search: 'livestock' }
    })

    expect(result.view.context.transporterRows.map((row) => row.name)).toEqual([
      GARCIA_NAME,
      ABERDEEN_NAME,
      'Finnish Livestock Oy'
    ])
    expect(result.view.context.pagination).toBeNull()
  })

  it('Should build the page links from the search term and the ticked transporter', async () => {
    await seedAddedTransporters(ADDED_COUNT)

    const result = await driveHandler(getHandler, {
      query: { search: SEARCH_MATCHING_ADDED, selected: GARCIA_ID }
    })

    const { pagination } = result.view.context
    expect(
      new URL(pagination.next.href, 'http://x').searchParams.get('page')
    ).toBe('2')
    expect(
      new URL(pagination.next.href, 'http://x').searchParams.get('search')
    ).toBe(SEARCH_MATCHING_ADDED)
    expect(
      new URL(pagination.next.href, 'http://x').searchParams.get('selected')
    ).toBe(GARCIA_ID)
  })

  it('Should search every transporter, not only the page on screen, and page the matches', async () => {
    await seedAddedTransporters(ADDED_COUNT)

    const result = await driveHandler(getHandler, {
      query: { search: SEARCH_MATCHING_ADDED }
    })

    expect(result.view.context.transporterRows).toHaveLength(
      TRANSPORTERS_A_PAGE
    )
    expect(
      result.view.context.transporterRows.every((row) =>
        row.name.startsWith('Hill Haulage')
      )
    ).toBe(true)
    expect(result.view.context.announcement).toBe(
      copy.transporters.resultsCount(TRANSPORTERS_A_PAGE, ADDED_COUNT)
    )
  })

  it('Should hold the rest of a search on its second page', async () => {
    await seedAddedTransporters(ADDED_COUNT)

    const result = await driveHandler(getHandler, {
      query: { search: SEARCH_MATCHING_ADDED, page: '2' }
    })

    expect(result.view.context.transporterRows).toHaveLength(
      ADDED_COUNT - TRANSPORTERS_A_PAGE
    )
  })

  it('Should start a submitted search at its first page, however far the trader had paged', async () => {
    await seedAddedTransporters(ADDED_COUNT)

    const result = await driveHandler(postHandler, {
      payload: { action: 'search', search: SEARCH_MATCHING_ADDED, page: '2' }
    })

    expect(result.view.context.page).toBe(1)
    expect(result.view.context.transporterRows).toHaveLength(
      TRANSPORTERS_A_PAGE
    )
  })

  it('Should serve the last page, logged once, when the page asked for is past it', async () => {
    await seedAddedTransporters(ADDED_COUNT)

    const result = await driveHandler(getHandler, { query: { page: '99' } })

    const lastPage = Math.ceil(
      (parties().length + ADDED_COUNT) / TRANSPORTERS_A_PAGE
    )
    expect(result.view.context.page).toBe(lastPage)
    expect(pagingLogsOf(result.logger)).toEqual([
      ecsLine({
        level: 'info',
        fields: journeyEventFields({ journeyId: result.journeyId }),
        message: messageNaming(
          'Transporter list page is past the last page, serving the last page',
          { requestedPage: 99, servedPage: lastPage }
        )
      })
    ])
  })

  it.each(['0', '-1', 'two', '3abc', '2.9'])(
    'Should serve the first page, logged once, when the page asked for is %s',
    async (asked) => {
      await seedAddedTransporters(ADDED_COUNT)

      const result = await driveHandler(getHandler, { query: { page: asked } })

      expect(result.view.context.page).toBe(1)
      expect(pagingLogsOf(result.logger)).toEqual([
        ecsLine({
          level: 'info',
          fields: journeyEventFields({ journeyId: result.journeyId }),
          message: messageNaming(
            'Transporter list page is not a page number, serving the first page',
            { requestedPage: asked, servedPage: 1 }
          )
        })
      ])
    }
  )
})

describe('/transporters — paging and the selected-in-the-list transporter', () => {
  useStubbedJourney(SET_ID, dispatchPages)
  forgetAddedTransportersAroundEachTest()

  const firstRowOfPageTwo = async (query = {}) => {
    const { view } = await driveHandler(getHandler, {
      query: { ...query, page: '2' }
    })
    return view.context.transporterRows[0]
  }

  const notificationHolding = (row) => ({
    transporterType: row.type,
    [row.type === COMMERCIAL ? 'commercialTransporter' : 'privateTransporter']:
      { id: row.id, name: row.name }
  })

  it('Should open on the page holding the transporter already on the notification, with its radio checked', async () => {
    await seedAddedTransporters(ADDED_COUNT)
    const rowOnSecondPage = await firstRowOfPageTwo()

    const result = await driveHandler(getHandler, {
      query: { search: '' },
      seed: notificationHolding(rowOnSecondPage)
    })

    expect(result.view.context.page).toBe(2)
    expect(checkedRowIdsOf(result.view.context)).toEqual([rowOnSecondPage.id])
  })

  it.each(['two', '0', '-1', '3abc'])(
    'Should open on the first page, not the one holding the saved transporter, when the page asked for is %s',
    async (asked) => {
      await seedAddedTransporters(ADDED_COUNT)
      const rowOnSecondPage = await firstRowOfPageTwo()

      const result = await driveHandler(getHandler, {
        query: { page: asked },
        seed: notificationHolding(rowOnSecondPage)
      })

      expect(result.view.context.page).toBe(1)
      expect(checkedRowIdsOf(result.view.context)).toEqual([])
    }
  )

  it('Should open on the page asked for, not the one holding the saved transporter', async () => {
    await seedAddedTransporters(ADDED_COUNT)
    const rowOnSecondPage = await firstRowOfPageTwo()

    const result = await driveHandler(getHandler, {
      query: { page: '1' },
      seed: notificationHolding(rowOnSecondPage)
    })

    expect(result.view.context.page).toBe(1)
    expect(checkedRowIdsOf(result.view.context)).toEqual([])
  })

  it('Should open a submitted search on its first page, even when it is empty and the saved transporter is on a later page', async () => {
    await seedAddedTransporters(ADDED_COUNT)
    const rowOnSecondPage = await firstRowOfPageTwo()

    const result = await driveHandler(postHandler, {
      payload: { action: 'search', search: '' },
      seed: notificationHolding(rowOnSecondPage)
    })

    expect(result.view.context.page).toBe(1)
  })

  it('Should open a search on its first page, even when the saved transporter is on a later page of the matches', async () => {
    await seedAddedTransporters(ADDED_COUNT)
    const matchOnSecondPage = await firstRowOfPageTwo({
      search: SEARCH_MATCHING_ADDED
    })

    const result = await driveHandler(getHandler, {
      query: { search: SEARCH_MATCHING_ADDED },
      seed: notificationHolding(matchOnSecondPage)
    })

    expect(result.view.context.page).toBe(1)
    expect(checkedRowIdsOf(result.view.context)).toEqual([])
  })

  it('Should hold the transporter the page link carried as chosen, with no row checked, when the search leaves it off the list', async () => {
    await seedAddedTransporters(ADDED_COUNT)

    const result = await driveHandler(getHandler, {
      query: { search: SEARCH_MATCHING_ADDED, selected: GARCIA_ID }
    })

    expect(result.view.context.selectedId).toBe(GARCIA_ID)
    expect(checkedRowIdsOf(result.view.context)).toEqual([])
  })

  it('Should carry the selected-in-the-list transporter on a page that does not hold its row', async () => {
    await seedAddedTransporters(ADDED_COUNT)
    const rowOnPageOne = (await driveHandler(getHandler)).view.context
      .transporterRows[0]

    const result = await driveHandler(getHandler, {
      query: { page: '2', selected: rowOnPageOne.id }
    })

    expect(result.view.context.selectedInList).toEqual({
      id: rowOnPageOne.id,
      name: rowOnPageOne.name
    })
    expect(checkedRowIdsOf(result.view.context)).toEqual([])
  })

  it('Should carry the selected-in-the-list transporter when the search leaves its row out', async () => {
    await seedAddedTransporters(ADDED_COUNT)

    const result = await driveHandler(getHandler, {
      query: { search: SEARCH_MATCHING_ADDED, selected: GARCIA_ID }
    })

    expect(result.view.context.selectedInList).toEqual({
      id: GARCIA_ID,
      name: GARCIA_NAME
    })
  })

  it('Should carry no selected-in-the-list transporter when nothing is selected', async () => {
    const result = await driveHandler(getHandler)

    expect(result.view.context.selectedInList).toBeUndefined()
  })

  it('Should hold the first of a repeated selected parameter as the transporter chosen', async () => {
    const result = await driveHandler(getHandler, {
      query: { selected: [ABERDEEN_ID, GARCIA_ID] }
    })

    expect(result.view.context.selectedId).toBe(ABERDEEN_ID)
    expect(checkedRowIdsOf(result.view.context)).toEqual([ABERDEEN_ID])
  })

  it('Should save the transporter carried in the form when its row is on another page', async () => {
    await seedAddedTransporters(ADDED_COUNT)

    const result = await driveHandler(postHandler, {
      payload: { action: 'save', selected: GARCIA_ID, page: '1' }
    })

    expect(result.after.commercialTransporter.name).toBe(GARCIA_NAME)
    expect(result.response.redirect).toBeTruthy()
  })

  it('Should save the ticked transporter over the one carried in the form', async () => {
    const result = await driveHandler(postHandler, {
      payload: {
        action: 'save',
        selected: GARCIA_ID,
        transporter: ABERDEEN_ID
      }
    })

    expect(result.after.privateTransporter.name).toBe(ABERDEEN_NAME)
  })

  it('Should show again the page a refused save was posted from', async () => {
    await seedAddedTransporters(ADDED_COUNT)

    const result = await driveHandler(postHandler, {
      payload: { action: 'save', transporter: NOT_ON_THE_LIST, page: '2' }
    })

    expect(result.response.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
    expect(result.view.context.page).toBe(2)
  })

  it('Should refuse a carried transporter that is not on the list', async () => {
    const result = await driveHandler(postHandler, {
      payload: { action: 'save', selected: NOT_ON_THE_LIST }
    })

    expect(result.view.context.errors.transporter).toBeTruthy()
    expect(result.after.transporterType).toBeUndefined()
  })
})

describe('/transporters — Back link', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  itSendsBackToWhereTheTraderCameFrom(getHandler, {
    previousPage: 'port-of-entry'
  })

  itSendsBackToWhereTheTraderCameFromOnRefusal(postHandler, {
    savedPage: 'port-of-entry',
    payload: { transporter: NOT_ON_THE_LIST }
  })
})

describe('GET /transporters — the Add a transporter link', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should open the type question carrying the review on the trail when opened from a review Change link', async () => {
    const result = await driveHandler(getHandler, {
      query: reviewChangeLinkQuery()
    })

    expect(result.view.context.addHref).toBe(
      withTrail(pagePath(result.journeyId, transporterAddPage.slug), [
        REVIEW_SLUG
      ])
    )
  })
})

describe('GET /transporters — the added-transporter banner', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should show the banner naming the sentence-cased transporter and clear it from the session', async () => {
    const result = await driveHandler(getHandler, {
      startingFrom: [
        withFlowOnlyAnswers({
          [JUST_ADDED_TRANSPORTER_NAME]: 'Jean Dupont Transport SARL'
        })
      ]
    })

    expect(result.view.context.successBanner).toEqual({
      titleText: copy.transporters.addedBanner.title,
      text: 'Jean dupont transport sarl transporter added'
    })
    expect(
      result.cookies[flowOnlyAnswersCookie()][result.journeyId][
        JUST_ADDED_TRANSPORTER_NAME
      ]
    ).toBeNull()
  })

  it('Should show no banner on a second GET, after the first one cleared it', async () => {
    const first = await driveHandler(getHandler, {
      startingFrom: [
        withFlowOnlyAnswers({ [JUST_ADDED_TRANSPORTER_NAME]: 'Hill Haulage' })
      ]
    })

    const second = await driveHandler(getHandler, {
      journeyId: first.journeyId,
      state: first.cookies
    })

    expect(second.view.context.successBanner).toBeNull()
  })

  it('Should show no banner on an ordinary visit', async () => {
    const result = await driveHandler(getHandler)

    expect(result.view.context.successBanner).toBeNull()
  })
})

describe('GET /transporters — an unfinished add', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  const restartFlagOf = (result) =>
    result.cookies[flowOnlyAnswersCookie()]?.[result.journeyId]?.[
      TRANSPORTER_TYPE_RESTART
    ]

  it('Should flag the type question to restart blank for a type left over from an add that was never saved, without touching the stored type itself', async () => {
    const result = await driveHandler(getHandler, {
      seed: { transporterType: PRIVATE }
    })

    expect(result.after.transporterType).toBe(PRIVATE)
    expect(restartFlagOf(result)).toBe(true)
  })

  it('Should flag the type question to restart blank for a type chosen on the question but never saved', async () => {
    const result = await driveHandler(getHandler, {
      startingFrom: [
        withFlowOnlyAnswers({ [TRANSPORTER_TYPE_CHOSEN]: PRIVATE })
      ]
    })

    expect(restartFlagOf(result)).toBe(true)
  })

  it('Should leave the restart flag unset for a type chosen on the question whose details were entered', async () => {
    const result = await driveHandler(getHandler, {
      startingFrom: [
        withFlowOnlyAnswers({
          [TRANSPORTER_TYPE_CHOSEN]: PRIVATE,
          [TRANSPORTER_ADD_IN_PROGRESS]: {
            [PRIVATE]: { addressLine1: '1 Way' }
          }
        })
      ]
    })

    expect(restartFlagOf(result)).toBeFalsy()
  })

  it('Should leave the restart flag unset for a saved private transporter', async () => {
    const result = await driveHandler(getHandler, {
      seed: {
        transporterType: PRIVATE,
        privateTransporter: { id: ABERDEEN_ID, name: ABERDEEN_NAME }
      }
    })

    expect(result.after.transporterType).toBe(PRIVATE)
    expect(restartFlagOf(result)).toBeFalsy()
  })

  it('Should leave the restart flag unset for a saved commercial transporter', async () => {
    const result = await driveHandler(getHandler, {
      seed: {
        transporterType: COMMERCIAL,
        commercialTransporter: { id: GARCIA_ID, name: GARCIA_NAME }
      }
    })

    expect(result.after.transporterType).toBe(COMMERCIAL)
    expect(restartFlagOf(result)).toBeFalsy()
  })

  it('Should leave the restart flag unset for an unfinished add that has remembered values', async () => {
    const result = await driveHandler(getHandler, {
      seed: { transporterType: PRIVATE },
      startingFrom: [
        withFlowOnlyAnswers({
          [TRANSPORTER_ADD_IN_PROGRESS]: {
            [PRIVATE]: { addressLine1: '1 Way' }
          }
        })
      ]
    })

    expect(result.after.transporterType).toBe(PRIVATE)
    expect(restartFlagOf(result)).toBeFalsy()
  })

  const RESTART_LOG_MESSAGE =
    'Transporter type question will restart blank: the trader never saved an add for it'

  it('Should log the abandonment and commit the restart flag once, not again on a second GET of the same abandoned state', async () => {
    const first = await driveHandler(getHandler, {
      seed: { transporterType: PRIVATE }
    })

    expect(restartFlagOf(first)).toBe(true)
    expectOneLogged(first.logger, {
      level: 'info',
      message: `${RESTART_LOG_MESSAGE} for transporterType ${PRIVATE}`,
      fields: { event: { reference: first.journeyId } }
    })

    const second = await driveHandler(getHandler, {
      journeyId: first.journeyId,
      seed: { transporterType: PRIVATE },
      state: first.cookies
    })

    expect(
      entriesWithMessageStarting(second.logger, RESTART_LOG_MESSAGE)
    ).toEqual([])
    expect(second.cookies[flowOnlyAnswersCookie()]).toBeUndefined()
  })
})

describe('/transporters — the address book unavailable while a stored pick is checked', () => {
  useStubbedJourney(SET_ID, dispatchPages)
  resetMocksAndConfigAfterTests()

  it('Should keep the shipped pick and log one warning with the journey id and the organisation', async () => {
    let transporterCalls = 0
    addressBookAnswering(() => {
      transporterCalls += 1
      return transporterCalls === 1
        ? { status: 503, statusText: 'Service Unavailable' }
        : addressBookPage([])
    })

    const result = await driveHandler(getHandler, {
      query: { page: '1' },
      seed: {
        transporterType: COMMERCIAL,
        commercialTransporter: { id: GARCIA_ID, name: GARCIA_NAME }
      }
    })

    expect(rowFor(result.view.context, GARCIA_ID).checked).toBe(true)
    expect(
      entriesWithMessageStarting(result.logger, 'Address book unavailable')
    ).toEqual([
      ecsLine({
        level: 'warn',
        message: `Address book unavailable while checking a stored transporter pick is still on the list; falling back to the shipped list for organisationId ${authenticatedCredentials.organisationId}`,
        fields: {
          error: {
            type: 'BackendRequestError',
            message:
              'address-book refused to list transporters: 503 Service Unavailable',
            stack_trace: expect.stringMatching(/^BackendRequestError: /)
          },
          event: { reference: result.journeyId },
          http: { response: { status_code: 503 } }
        }
      })
    ])
  })
})

const savedAnswerOf = (id) =>
  transporterAnswer(parties().find((record) => record.id === id))

describe('GET /transporters — a transporter already on the notification', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should show the saved transporter on its own, with the address, the approval number and the type, and no list', async () => {
    const result = await driveHandler(getHandler, {
      seed: savedAnswerOf(GARCIA_ID)
    })

    expect(result.view.context.selectedTransporter).toEqual({
      name: GARCIA_NAME,
      addressText:
        '43 East Hague Extension, Delectus sitodio p. Laborum Odio tempor, Quasoccaecat ut ear, 30055, Switzerland',
      approvalNumberText: 'Approval number: ES-T2-45001294',
      typeText: 'Commercial'
    })
    expect(result.view.context.transporterRows).toBeUndefined()
  })

  it('Should say the approval number is not applicable for a private transporter', async () => {
    const result = await driveHandler(getHandler, {
      seed: savedAnswerOf(ABERDEEN_ID)
    })

    expect(result.view.context.selectedTransporter).toMatchObject({
      approvalNumberText: 'Approval number: Not applicable',
      typeText: 'Private'
    })
  })

  it('Should link Change to the list with the saved transporter chosen', async () => {
    const result = await driveHandler(getHandler, {
      seed: savedAnswerOf(GARCIA_ID),
      startingFrom: [{ query: reviewChangeLinkQuery() }]
    })

    expect(result.view.context.changeHref).toBe(
      withTrail(
        `${pagePath(result.journeyId, 'transporters')}?selected=${GARCIA_ID}`,
        [REVIEW_SLUG]
      )
    )
  })

  it('Should carry the saved id in the form so Save and continue keeps the same transporter', async () => {
    const result = await driveHandler(getHandler, {
      seed: savedAnswerOf(GARCIA_ID)
    })

    expect(result.view.context.selectedId).toBe(GARCIA_ID)
  })

  it.each([
    { query: { selected: GARCIA_ID } },
    { query: { search: 'garcia' } },
    { query: { page: '1' } }
  ])(
    'Should show the list, not the summary, when the query carries $query',
    async ({ query }) => {
      const result = await driveHandler(getHandler, {
        seed: savedAnswerOf(GARCIA_ID),
        query
      })

      expect(result.view.context.selectedTransporter).toBeUndefined()
      expect(result.view.context.transporterRows.length).toBeGreaterThan(0)
    }
  )

  it('Should show the list with the no-longer-available error when the saved transporter holds no id', async () => {
    const result = await driveHandler(getHandler, {
      seed: {
        transporterType: COMMERCIAL,
        commercialTransporter: { name: GARCIA_NAME }
      }
    })

    expect(result.view.context.selectedTransporter).toBeUndefined()
    expect(result.view.context.errors.transporter).toBe(
      copy.transporters.errors.transporterNoLongerAvailable
    )
    expect(checkedRowIdsOf(result.view.context)).toEqual([])
  })
})

describe('GET /transporters — an added transporter the notification could not record the id of', () => {
  useStubbedJourney(SET_ID, dispatchPages)
  forgetAddedTransportersAroundEachTest()

  it('Should check the added transporter and show the no-longer-available error in the problem summary', async () => {
    const added = await seedOrganisationTransporter(
      authenticatedCredentials.organisationId,
      haulierWire()
    )

    const result = await driveHandler(getHandler, {
      query: { selected: added.id },
      seed: {
        transporterType: PRIVATE,
        privateTransporter: { name: haulierWire().name }
      }
    })

    expect(checkedRowIdsOf(result.view.context)).toEqual([added.id])
    expect(result.view.context.errorSummary.errorList).toEqual([
      {
        text: copy.transporters.errors.transporterNoLongerAvailable,
        href: TRANSPORTER_FIELD_HREF
      }
    ])
  })
})

describe('/transporters — two transporters the organisation added under one name', () => {
  const ORG = authenticatedCredentials.organisationId

  useStubbedJourney(SET_ID, dispatchPages)
  forgetAddedTransportersAroundEachTest()

  it('Should list both and check only the one the notification holds', async () => {
    const older = await seedOrganisationTransporter(ORG, haulierWire())
    const newer = await seedOrganisationTransporter(ORG, {
      ...haulierWire(),
      addressLine1: '22 Avenue des Fermes'
    })

    const result = await driveHandler(getHandler, {
      query: { search: '' },
      seed: {
        transporterType: PRIVATE,
        privateTransporter: { id: older.id, name: haulierWire().name }
      }
    })

    expect(idsOf(result.view.context).slice(0, 2)).toEqual([newer.id, older.id])
    expect(checkedRowIdsOf(result.view.context)).toEqual([older.id])
  })
})

describe('POST /transporters — what a pick commits', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it.each([
    { id: GARCIA_ID, answerKey: 'commercialTransporter' },
    { id: ABERDEEN_ID, answerKey: 'privateTransporter' }
  ])(
    'Should commit the id of the picked record on the $answerKey',
    async ({ id, answerKey }) => {
      const result = await driveHandler(postHandler, {
        payload: { action: 'save', transporter: id }
      })

      expect(result.after[answerKey].id).toBe(id)
    }
  )

  it('Should leave only the private transporter when a private pick replaces a commercial one', async () => {
    const result = await driveHandler(postHandler, {
      payload: { action: 'save', transporter: ABERDEEN_ID },
      seed: savedAnswerOf(GARCIA_ID)
    })

    expect(result.after.transporterType).toBe(PRIVATE)
    expect(result.after.privateTransporter.id).toBe(ABERDEEN_ID)
    expect(result.after.commercialTransporter).toBeUndefined()
  })

  it('Should keep the same transporter when Save and continue is chosen from the summary', async () => {
    const result = await driveHandler(postHandler, {
      payload: { action: 'save', selected: GARCIA_ID },
      seed: savedAnswerOf(GARCIA_ID)
    })

    expect(result.after.commercialTransporter.id).toBe(GARCIA_ID)
    expect(result.response.redirect).toBeTruthy()
  })

  it('Should keep the transporter the notification held, with no banner, after a recoverable save failure', async () => {
    const result = await driveHandler(postHandler, {
      payload: { action: 'save', transporter: GARCIA_ID },
      seed: savedAnswerOf(ABERDEEN_ID),
      startingFrom: [
        refusingSaves(loggedBackendRefusal(SAVE_TRANSPORTER_OPERATION))
      ]
    })

    expect(result.response.statusCode).toBe(HTTP_STATUS_INTERNAL_SERVER_ERROR)
    expect(result.response.context.successBanner).toBeNull()
    expect(result.after.transporterType).toBe(PRIVATE)
    expect(result.after.privateTransporter.id).toBe(ABERDEEN_ID)
    expect(result.after.commercialTransporter).toBeUndefined()
  })
})

describe('POST /transporters — Remove', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should clear the transporter and go back to the list carrying the trail, logging once', async () => {
    const result = await driveHandler(postHandler, {
      payload: { action: REMOVE_ACTION },
      seed: savedAnswerOf(GARCIA_ID),
      startingFrom: [{ query: reviewChangeLinkQuery() }]
    })

    expect(result.after.transporterType).toBeUndefined()
    expect(result.after.commercialTransporter).toBeUndefined()
    expect(result.after.privateTransporter).toBeUndefined()
    expect(result.response).toEqual({
      redirect: withTrail(pagePath(result.journeyId, 'transporters'), [
        REVIEW_SLUG
      ])
    })
    expectOneLogged(result.logger, {
      level: 'info',
      fields: journeyEventFields({ journeyId: result.journeyId }),
      message: messageNaming('Transporter removed from the notification', {
        transporterType: COMMERCIAL
      })
    })
  })

  it('Should show the summary of the transporter still held at 500 when the save is refused', async () => {
    const result = await driveHandler(postHandler, {
      payload: { action: REMOVE_ACTION },
      seed: savedAnswerOf(GARCIA_ID),
      startingFrom: [
        refusingSaves(loggedBackendRefusal(SAVE_TRANSPORTER_OPERATION))
      ]
    })

    expect(result.response.statusCode).toBe(HTTP_STATUS_INTERNAL_SERVER_ERROR)
    expect(result.response.context.recoverableError).toBe(true)
    expect(result.response.context.selectedTransporter.name).toBe(GARCIA_NAME)
    expect(result.after.commercialTransporter.id).toBe(GARCIA_ID)
  })
})

describe('GET /transporters — the View details return', () => {
  useStubbedJourney(SET_ID, dispatchPages)
  forgetAddedTransportersAroundEachTest()

  it('Should return to the list the trader left: the page, the chosen transporter and the trail', async () => {
    await seedAddedTransporters(ADDED_COUNT)
    const { view: pageTwo } = await driveHandler(getHandler, {
      query: { page: '2' }
    })
    const chosen = pageTwo.context.transporterRows[0]

    const result = await driveHandler(getHandler, {
      query: { selected: chosen.id },
      seed: {
        transporterType: PRIVATE,
        privateTransporter: { id: chosen.id, name: chosen.name }
      },
      startingFrom: [{ query: reviewChangeLinkQuery() }]
    })

    const detailsCellHtml =
      result.view.context.transporterTableRows[0].at(-1).html
    const [, href] = detailsCellHtml.match(/href="([^"]+)"/)
    expect(
      new URL(href.replaceAll('&amp;', '&')).searchParams.get('return')
    ).toBe(
      withTrail(
        `${pagePath(result.journeyId, 'transporters')}?page=2&selected=${chosen.id}`,
        [REVIEW_SLUG]
      )
    )
  })
})
