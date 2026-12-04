import { describe, expect, it } from 'vitest'

import { journeyEventFields } from '../../common/helpers/logging/log-fields.js'
import { messageNaming } from '../../common/helpers/logging/message-naming.js'
import { recordingLogger } from '../../common/test-helpers/ecs-log-lines.js'

import {
  itemsOnPage,
  pageAskedFor,
  pageAskedForLoggingInvalid,
  pageCountOf,
  pageHoldingFirst,
  paginationLinks,
  previousAndNextLinks,
  servedPageLoggingClamp,
  servedPageOf
} from './paging.js'

const PAGE_SIZE = 8
const LABELS = { previous: 'Previous', next: 'Next' }

const items = (count) =>
  Array.from({ length: count }, (_, index) => ({ id: `item-${index + 1}` }))

const hrefFor = (number) => `/select?page=${number}`

const linksFor = (overrides) =>
  paginationLinks(
    { page: 1, totalPages: 3, labels: LABELS, ...overrides },
    hrefFor
  )

const shapeOf = (page, totalPages) =>
  paginationLinks({ page, totalPages, labels: LABELS }, hrefFor).items.map(
    (item) => (item.ellipsis ? '…' : item.number)
  )

describe('#pageAskedFor', () => {
  it.each(['1', '2', '40'])('Should read "%s" as that page', (value) => {
    expect(pageAskedFor(value)).toBe(Number(value))
  })

  it.each(['0', '-1', '3abc', '2.9', '1e3', '', undefined])(
    'Should read %j as no page',
    (value) => {
      expect(pageAskedFor(value)).toBeUndefined()
    }
  )
})

const NOT_A_PAGE_MESSAGE = 'The page is not a page number, serving the first'
const PAST_THE_LAST_MESSAGE = 'The page is past the last, serving the last'

const loggingFor = (logger, message) => ({
  logger,
  journeyId: 'abc',
  details: { partyId: 'consignor' },
  message
})

describe('#pageAskedForLoggingInvalid', () => {
  it('Should give the page asked for and log nothing when it is a page number', () => {
    const logger = recordingLogger()

    const asked = pageAskedForLoggingInvalid(
      '2',
      loggingFor(logger, NOT_A_PAGE_MESSAGE)
    )

    expect(asked).toBe(2)
    expect(logger.entries).toEqual([])
  })

  it('Should give no page and log nothing when none was asked for', () => {
    const logger = recordingLogger()

    const asked = pageAskedForLoggingInvalid(
      undefined,
      loggingFor(logger, NOT_A_PAGE_MESSAGE)
    )

    expect(asked).toBeUndefined()
    expect(logger.entries).toEqual([])
  })

  it('Should give no page and log the value asked for, at info and once, when it is not a page number', () => {
    const logger = recordingLogger()

    const asked = pageAskedForLoggingInvalid(
      '3abc',
      loggingFor(logger, NOT_A_PAGE_MESSAGE)
    )

    expect(asked).toBeUndefined()
    expect(logger.entries).toEqual([
      expect.objectContaining({
        'log.level': 'info',
        ...journeyEventFields({ journeyId: 'abc' }),
        message: messageNaming(NOT_A_PAGE_MESSAGE, {
          partyId: 'consignor',
          requestedPage: '3abc',
          servedPage: 1
        })
      })
    ])
  })
})

describe('#servedPageLoggingClamp', () => {
  it('Should serve the page asked for and log nothing while the list reaches it', () => {
    const logger = recordingLogger()

    const served = servedPageLoggingClamp(
      2,
      9,
      PAGE_SIZE,
      loggingFor(logger, PAST_THE_LAST_MESSAGE)
    )

    expect(served).toBe(2)
    expect(logger.entries).toEqual([])
  })

  it('Should serve the last page and log the page asked for, at info and once, when the list stops short of it', () => {
    const logger = recordingLogger()

    const served = servedPageLoggingClamp(
      9,
      9,
      PAGE_SIZE,
      loggingFor(logger, PAST_THE_LAST_MESSAGE)
    )

    expect(served).toBe(2)
    expect(logger.entries).toEqual([
      expect.objectContaining({
        'log.level': 'info',
        ...journeyEventFields({ journeyId: 'abc' }),
        message: messageNaming(PAST_THE_LAST_MESSAGE, {
          partyId: 'consignor',
          requestedPage: 9,
          servedPage: 2
        })
      })
    ])
  })
})

describe('#pageCountOf', () => {
  it('Should count one page for a list that fits on one, and for an empty list', () => {
    expect(pageCountOf(8, PAGE_SIZE)).toBe(1)
    expect(pageCountOf(1, PAGE_SIZE)).toBe(1)
    expect(pageCountOf(0, PAGE_SIZE)).toBe(1)
  })

  it('Should count a further page for each item past a full one', () => {
    expect(pageCountOf(9, PAGE_SIZE)).toBe(2)
    expect(pageCountOf(16, PAGE_SIZE)).toBe(2)
    expect(pageCountOf(17, PAGE_SIZE)).toBe(3)
  })

  it('Should count pages of the size it is given', () => {
    expect(pageCountOf(9, 3)).toBe(3)
  })
})

describe('#servedPageOf', () => {
  it('Should serve the page asked for while the list reaches it', () => {
    expect(servedPageOf(2, 9, PAGE_SIZE)).toBe(2)
  })

  it('Should serve the last page when the list stops short of the page asked for', () => {
    expect(servedPageOf(9, 9, PAGE_SIZE)).toBe(2)
  })

  it('Should serve the first page when the list is empty', () => {
    expect(servedPageOf(3, 0, PAGE_SIZE)).toBe(1)
  })
})

describe('#itemsOnPage', () => {
  it('Should hold the first eight items on the first page', () => {
    expect(
      itemsOnPage(items(9), 1, PAGE_SIZE).map((record) => record.id)
    ).toEqual([
      'item-1',
      'item-2',
      'item-3',
      'item-4',
      'item-5',
      'item-6',
      'item-7',
      'item-8'
    ])
  })

  it('Should hold what is left on the page after it', () => {
    expect(
      itemsOnPage(items(9), 2, PAGE_SIZE).map((record) => record.id)
    ).toEqual(['item-9'])
  })
})

describe('#pageHoldingFirst', () => {
  const isItem = (id) => (record) => record.id === id

  it('Should name the page whose slice holds the wanted item', () => {
    expect(pageHoldingFirst(items(20), isItem('item-8'), PAGE_SIZE)).toBe(1)
    expect(pageHoldingFirst(items(20), isItem('item-9'), PAGE_SIZE)).toBe(2)
    expect(pageHoldingFirst(items(20), isItem('item-17'), PAGE_SIZE)).toBe(3)
  })

  it('Should name the first page when no item is wanted', () => {
    expect(pageHoldingFirst(items(20), isItem('item-99'), PAGE_SIZE)).toBe(1)
  })
})

describe('#previousAndNextLinks', () => {
  it('Should offer nothing while one page holds everything', () => {
    expect(
      previousAndNextLinks({ page: 1, totalPages: 1, labels: LABELS }, hrefFor)
    ).toBeNull()
  })

  it('Should offer next and no previous on the first page', () => {
    const links = previousAndNextLinks(
      { page: 1, totalPages: 3, labels: LABELS },
      hrefFor
    )

    expect(links.previous).toBeUndefined()
    expect(links.next).toEqual({ href: hrefFor(2), text: LABELS.next })
  })
})

describe('#paginationLinks', () => {
  it('Should offer nothing while one page holds every item', () => {
    expect(linksFor({ totalPages: 1 })).toBeNull()
  })

  it('Should offer next and no previous on the first page', () => {
    const links = linksFor({ page: 1 })

    expect(links.previous).toBeUndefined()
    expect(links.next).toEqual({ href: hrefFor(2), text: LABELS.next })
  })

  it('Should offer previous and no next on the last page', () => {
    const links = linksFor({ page: 3 })

    expect(links.previous).toEqual({ href: hrefFor(2), text: LABELS.previous })
    expect(links.next).toBeUndefined()
  })

  it('Should word the paging links in the language the page is in', () => {
    const links = linksFor({
      page: 2,
      labels: { previous: 'Blaenorol', next: 'Nesaf' }
    })

    expect(links.previous.text).toBe('Blaenorol')
    expect(links.next.text).toBe('Nesaf')
  })

  it('Should build every link, previous and next included, from the page it opens', () => {
    const links = linksFor({ page: 2, totalPages: 9 })

    expect(links.previous.href).toBe(hrefFor(1))
    expect(links.next.href).toBe(hrefFor(3))
    for (const numbered of links.items.filter((item) => !item.ellipsis)) {
      expect(numbered.href).toBe(hrefFor(numbered.number))
    }
  })

  it('Should mark the page being shown as the current item', () => {
    const current = linksFor({ page: 2 }).items.filter((item) => item.current)

    expect(current).toEqual([{ number: 2, href: hrefFor(2), current: true }])
  })

  it('Should number every page while they all fit beside the current one', () => {
    expect(shapeOf(1, 3)).toEqual([1, 2, 3])
  })

  it('Should hold the first, last and either side of the current page, with an ellipsis across each gap', () => {
    expect(shapeOf(5, 9)).toEqual([1, '…', 4, 5, 6, '…', 9])
  })

  it('Should show no ellipsis where the pages either side of the current one reach the first and last', () => {
    expect(shapeOf(3, 5)).toEqual([1, 2, 3, 4, 5])
  })

  it('Should stand an ellipsis in for a gap of a single page, as the address book list does', () => {
    expect(shapeOf(4, 5)).toEqual([1, '…', 3, 4, 5])
  })
})
