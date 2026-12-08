import { journeyEventFields } from '../../common/helpers/logging/log-fields.js'
import { messageNaming } from '../../common/helpers/logging/message-naming.js'
import { FIRST_PAGE } from '../../../client/common/helpers/first-page.js'

export { FIRST_PAGE }

const A_WHOLE_NUMBER = /^\d+$/

export const pageAskedFor = (value) => {
  if (!A_WHOLE_NUMBER.test(value ?? '')) {
    return undefined
  }
  const asked = Number(value)
  return asked >= FIRST_PAGE ? asked : undefined
}

const logPageServed = (
  { logger, journeyId, details, message },
  requestedPage,
  servedPage
) =>
  logger.info(
    journeyEventFields({ journeyId }),
    messageNaming(message, { ...details, requestedPage, servedPage })
  )

export const pageAskedForLoggingInvalid = (requestedValue, logging) => {
  const asked = pageAskedFor(requestedValue)
  if (asked !== undefined || requestedValue === undefined) {
    return asked
  }
  logPageServed(logging, requestedValue, FIRST_PAGE)
  return FIRST_PAGE
}

export const pageCountOf = (foundCount, pageSize) =>
  Math.max(FIRST_PAGE, Math.ceil(foundCount / pageSize))

export const servedPageOf = (requestedPage, foundCount, pageSize) =>
  Math.min(requestedPage, pageCountOf(foundCount, pageSize))

export const servedPageLoggingClamp = (
  requestedPage,
  foundCount,
  pageSize,
  logging
) => {
  const served = servedPageOf(requestedPage, foundCount, pageSize)
  if (served !== requestedPage) {
    logPageServed(logging, requestedPage, served)
  }
  return served
}

export const itemsOnPage = (items, page, pageSize) => {
  const from = (page - FIRST_PAGE) * pageSize
  return items.slice(from, from + pageSize)
}

export const pageHoldingFirst = (items, isWanted, pageSize) => {
  const index = items.findIndex(isWanted)
  return index === -1 ? FIRST_PAGE : Math.floor(index / pageSize) + FIRST_PAGE
}

export const previousAndNextLinks = ({ page, totalPages, labels }, hrefFor) => {
  const minimumPagesToPaginate = 2
  if (totalPages < minimumPagesToPaginate) {
    return null
  }
  return {
    previous:
      page > FIRST_PAGE
        ? { href: hrefFor(page - 1), text: labels.previous }
        : undefined,
    next:
      page < totalPages
        ? { href: hrefFor(page + 1), text: labels.next }
        : undefined
  }
}

const numbersToShow = (page, totalPages) => {
  const eitherSideOfCurrent = 1
  const shown = [
    FIRST_PAGE,
    page - eitherSideOfCurrent,
    page,
    page + eitherSideOfCurrent,
    totalPages
  ].filter((number) => number >= FIRST_PAGE && number <= totalPages)
  return [...new Set(shown)].sort((left, right) => left - right)
}

const itemsWithEllipses = (numbers, page, hrefFor) =>
  numbers.flatMap((number, index, shown) => {
    const item = { number, href: hrefFor(number), current: number === page }
    const skipsPages = index > 0 && number - shown[index - 1] > 1
    return skipsPages ? [{ ellipsis: true }, item] : [item]
  })

export const paginationLinks = ({ page, totalPages, labels }, hrefFor) => {
  const links = previousAndNextLinks({ page, totalPages, labels }, hrefFor)
  if (links === null) {
    return null
  }
  return {
    ...links,
    items: itemsWithEllipses(numbersToShow(page, totalPages), page, hrefFor)
  }
}
