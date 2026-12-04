// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAll } from 'govuk-frontend'
import {
  APPROVED,
  PRIVATE
} from '../../../server/app/services/transporters/index.js'
import { matchingTransporters } from '../../../server/app/sets/live-animals/journeys/linear/features/transport/transporters/rows.js'
import {
  listHref,
  listViewModel,
  TRANSPORTERS_A_PAGE
} from '../../../server/app/sets/live-animals/journeys/linear/features/transport/transporters/list-view-model.js'
import {
  FIRST_PAGE,
  pageAskedFor,
  servedPageOf
} from '../../../server/app/shared/paging.js'
import { nunjucksConfig } from '../../../config/nunjucks/nunjucks.js'
import { copy as sharedCopy } from '../../../server/app/shared/copy.en.js'
import { copy } from '../../../server/app/sets/live-animals/journeys/linear/features/transport/copy/copy.en.js'
import TransporterFilter from './transporter-filter.js'

const BOLD_CLASS = 'govuk-\\!-font-weight-bold'

const record = (id, name) => ({
  id,
  type: PRIVATE,
  status: APPROVED,
  name,
  address: { addressLine1: `${id} Road`, country: 'United Kingdom' }
})

const alphaHaulage = Array.from({ length: 12 }, (_, index) =>
  record(`alpha-${index + 1}`, `Alpha Haulage ${index + 1}`)
)
const betaTransport = Array.from({ length: 8 }, (_, index) =>
  record(`beta-${index + 1}`, `Beta Transport ${index + 1}`)
)
const records = [...betaTransport, ...alphaHaulage]

const TRANSPORTERS_TEMPLATE =
  'live-animals/journeys/linear/features/transport/transporters/transporters.njk'
const JOURNEY_ID = 'abc'
const RETURN_PATH = `/live-animals/notifications/${JOURNEY_ID}/transporters`

const environment = nunjucksConfig.options.compileOptions.environment

const listPageHtml = (url) => {
  const term = url.searchParams.get('search') ?? ''
  const selectedId = url.searchParams.get('selected') ?? undefined
  const found = matchingTransporters(records, term)
  const list = listViewModel({
    found,
    page: servedPageOf(
      pageAskedFor(url.searchParams.get('page')) ?? FIRST_PAGE,
      found.length,
      TRANSPORTERS_A_PAGE
    ),
    selectedId,
    returnPath: RETURN_PATH,
    hrefForPage: (number) =>
      listHref(JOURNEY_ID, { query: term, page: number, selectedId, trail: [] })
  })
  return environment.render(TRANSPORTERS_TEMPLATE, {
    assetPath: '/public/assets',
    getAssetPath: (asset) => `/public/${asset}`,
    userSession: { isAuthenticated: true, displayName: 'Andrew Farmer' },
    copy: copy.transporters,
    sharedCopy,
    errors: {},
    query: term,
    selectedId,
    page: list.page,
    announcement: list.announcement,
    pagination: list.pagination,
    transporterRows: list.rows,
    transporterTableRows: list.tableRows
  })
}

const moduleHtmlOf = (pageHtml) => {
  const page = document.createElement('div')
  page.innerHTML = pageHtml
  return page.querySelector('[data-module="app-transporter-filter"]').outerHTML
}

let fetchedUrls

const mountFilter = ({ term = '', selectedId } = {}) => {
  const url = new URL('http://localhost/')
  if (term) {
    url.searchParams.set('search', term)
  }
  if (selectedId) {
    url.searchParams.set('selected', selectedId)
  }
  document.body.innerHTML = `<form>${moduleHtmlOf(listPageHtml(url))}</form>`
  document.body.classList.add('govuk-frontend-supported')
  const [filter] = createAll(TransporterFilter, undefined, {
    scope: document.body
  })
  return {
    filter,
    searchBox: document.querySelector('input[name="search"]'),
    searchButton: document.querySelector('button[name="action"]'),
    liveRegion: document.querySelector('[data-transporter-shown]')
  }
}

const results = () => document.querySelector('[data-transporter-results]')

const shownNames = () =>
  [...results().querySelectorAll('tbody tr')].map(
    (row) => row.cells[1].textContent
  )

const paginationLink = (text) =>
  [...results().querySelectorAll('.govuk-pagination a')].find((link) =>
    link.textContent.includes(text)
  )

const type = (searchBox, term) => {
  searchBox.value = term
  searchBox.dispatchEvent(new Event('input', { bubbles: true }))
}

const boldTextIn = (cell) =>
  [...cell.querySelectorAll(`.${BOLD_CLASS}`)].map((bold) => bold.textContent)

const JSDOM_MOUNT_TIMEOUT = 15000

describe('TransporterFilter', () => {
  beforeEach(() => {
    fetchedUrls = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url) => {
        fetchedUrls.push(url)
        return { ok: true, text: async () => listPageHtml(url) }
      })
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it(
    'Should show the first eight transporters matching across every page, with the paging links, when a term is typed',
    async () => {
      const { searchBox } = mountFilter()

      type(searchBox, 'alpha')

      await vi.waitFor(() =>
        expect(shownNames()).toEqual(
          alphaHaulage.slice(0, 8).map((alpha) => alpha.name)
        )
      )
      expect(paginationLink('Next')).toBeDefined()
      expect(paginationLink('Next').getAttribute('href')).toContain(
        'search=alpha'
      )
    },
    JSDOM_MOUNT_TIMEOUT
  )

  it('Should ask the server once for the term typed after a pause, not once per key', async () => {
    const { searchBox } = mountFilter()

    type(searchBox, 'a')
    type(searchBox, 'al')
    type(searchBox, 'alp')

    await vi.waitFor(() => expect(fetchedUrls).toHaveLength(1))
    expect(fetchedUrls[0].searchParams.get('search')).toBe('alp')
  })

  it('Should bold the letters matching the term in the rows the server returns', async () => {
    const { searchBox } = mountFilter()

    type(searchBox, 'beta')

    await vi.waitFor(() => {
      const [firstRow] = results().querySelectorAll('tbody tr')
      expect(boldTextIn(firstRow.cells[1])).toEqual(['Beta'])
    })
  })

  it('Should announce how many transporters were found across every page', async () => {
    const { searchBox, liveRegion } = mountFilter()

    type(searchBox, 'alpha')

    await vi.waitFor(() =>
      expect(liveRegion.textContent).toBe(copy.transporters.resultsCount(8, 12))
    )
  })

  it('Should show the empty-state message in place of the table when nothing matches', async () => {
    const { searchBox, liveRegion } = mountFilter()

    type(searchBox, 'no such transporter')

    await vi.waitFor(() =>
      expect(results().textContent).toContain(copy.transporters.noMatches)
    )
    expect(results().querySelector('table')).toBeNull()
    expect(liveRegion.textContent).toBe(copy.transporters.noMatches)
  })

  it('Should send the ticked transporter with the term, and keep it ticked when its row is on the new page', async () => {
    const { searchBox, liveRegion } = mountFilter()
    results().querySelector('input[value="beta-2"]').click()

    type(searchBox, 'beta')

    await vi.waitFor(() => expect(liveRegion.textContent).not.toBe(''))
    expect(fetchedUrls[0].searchParams.get('selected')).toBe('beta-2')
    expect(
      results().querySelector('input[type="radio"][value="beta-2"]').checked
    ).toBe(true)
  })

  it('Should carry the ticked transporter in the form when its row is on another page', async () => {
    const { searchBox } = mountFilter({ selectedId: 'beta-3' })

    type(searchBox, 'alpha')

    await vi.waitFor(() =>
      expect(results().querySelector('input[type="radio"]:checked')).toBeNull()
    )
    expect(results().querySelector('input[name="selected"]').value).toBe(
      'beta-3'
    )
  })

  it('Should ask for the search term again when the search button is pressed, with no pause and no form submission', async () => {
    const { searchBox, searchButton } = mountFilter()
    searchBox.value = 'alpha'

    const notCancelled = searchButton.dispatchEvent(
      new Event('click', { bubbles: true, cancelable: true })
    )

    expect(notCancelled).toBe(false)
    expect(fetchedUrls).toHaveLength(1)
    await vi.waitFor(() =>
      expect(shownNames()).toEqual(
        alphaHaulage.slice(0, 8).map((alpha) => alpha.name)
      )
    )
  })

  it('Should follow a paging link in the page, asking for that page with the ticked transporter, and move focus to the results', async () => {
    mountFilter({ term: 'alpha' })
    results().querySelector('input[value="alpha-3"]').click()

    const clicked = paginationLink('Next').dispatchEvent(
      new window.MouseEvent('click', { bubbles: true, cancelable: true })
    )

    expect(clicked).toBe(false)
    await vi.waitFor(() =>
      expect(shownNames()).toEqual(
        alphaHaulage.slice(8).map((alpha) => alpha.name)
      )
    )
    expect(fetchedUrls[0].searchParams.get('page')).toBe('2')
    expect(fetchedUrls[0].searchParams.get('search')).toBe('alpha')
    expect(fetchedUrls[0].searchParams.get('selected')).toBe('alpha-3')
    expect(document.activeElement).toBe(results())
  })

  it('Should leave a modified click on a paging link to the browser', () => {
    mountFilter({ term: 'alpha' })

    const clicked = paginationLink('Next').dispatchEvent(
      new window.MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        ctrlKey: true
      })
    )

    expect(clicked).toBe(true)
    expect(fetchedUrls).toHaveLength(0)
  })

  it('Should leave the View details link intact when the search term matches the transporter name', async () => {
    const { searchBox } = mountFilter()

    type(searchBox, 'beta')

    await vi.waitFor(() => {
      const [firstRow] = results().querySelectorAll('tbody tr')
      expect(boldTextIn(firstRow.cells[1])).toEqual(['Beta'])
    })
    const [firstRow] = results().querySelectorAll('tbody tr')
    const detailsLink = [...firstRow.cells].at(-1).querySelector('a')
    expect(detailsLink.textContent).toContain(betaTransport[0].name)
  })

  it('Should leave the select cell intact when the search term matches the transporter name', async () => {
    const { searchBox } = mountFilter()

    type(searchBox, 'beta')

    await vi.waitFor(() => {
      const [firstRow] = results().querySelectorAll('tbody tr')
      expect(boldTextIn(firstRow.cells[1])).toEqual(['Beta'])
    })
    const [firstRow] = results().querySelectorAll('tbody tr')
    expect(
      firstRow.cells[0].querySelector('input[type="radio"]')
    ).not.toBeNull()
  })

  it('Should ask for the first page, with no search term, when the box is emptied', async () => {
    const { searchBox } = mountFilter({ term: 'alpha' })

    type(searchBox, '')

    await vi.waitFor(() => expect(fetchedUrls).toHaveLength(1))
    expect(fetchedUrls[0].searchParams.get('page')).toBe('1')
    expect(fetchedUrls[0].searchParams.has('search')).toBe(false)
  })

  it('Should hand the trader to the server when a request fails', async () => {
    const { filter, searchBox } = mountFilter()
    const leaveForServer = vi
      .spyOn(filter, 'leaveForServer')
      .mockImplementation(() => {})
    fetch.mockRejectedValueOnce(new Error('network down'))

    type(searchBox, 'alpha')

    await vi.waitFor(() => expect(leaveForServer).toHaveBeenCalledTimes(1))
    expect(leaveForServer.mock.calls[0][0].searchParams.get('search')).toBe(
      'alpha'
    )
  })

  it('Should leave the trader where they are when an older request fails after a newer one has started', async () => {
    const { filter, searchBox, searchButton } = mountFilter()
    const leaveForServer = vi
      .spyOn(filter, 'leaveForServer')
      .mockImplementation(() => {})
    fetch.mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          setTimeout(() => reject(new Error('network down')), 100)
        })
    )
    searchBox.value = 'beta'
    searchButton.click()
    searchBox.value = 'alpha'
    searchButton.click()

    await vi.waitFor(() => expect(shownNames()[0]).toBe(alphaHaulage[0].name))
    await new Promise((resolve) => {
      setTimeout(resolve, 200)
    })
    expect(leaveForServer).not.toHaveBeenCalled()
  })

  it('Should bold the term already in the box when the page loads', () => {
    mountFilter({ term: 'alpha' })

    const [firstRow] = results().querySelectorAll('tbody tr')
    expect(boldTextIn(firstRow.cells[1])).toEqual(['Alpha'])
  })
})
