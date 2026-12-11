import { pagePath } from '../../../../../../../shared/paths.js'
import { withTrail } from '../../../../../../../shared/kit.js'
import {
  FIRST_PAGE,
  itemsOnPage,
  pageCountOf,
  pageHoldingFirst,
  paginationLinks
} from '../../../../../../../shared/paging.js'
import { copyFor } from '../../../../../../../shared/copy.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'
import { transporterRows, transporterTableRows } from './rows.js'
import { TRANSPORTERS_A_PAGE } from './page-size.js'
import { transportersPage } from '../page.js'

const copy = copyFor({ en, cy }).transporters

export const pageToOpen = ({ found, selectedId, searched }) =>
  searched
    ? FIRST_PAGE
    : pageHoldingFirst(
        found,
        (record) => record.id === selectedId,
        TRANSPORTERS_A_PAGE
      )

export const listHref = (journeyId, { query, page, selectedId, trail }) => {
  const params = new URLSearchParams()
  if (query) {
    params.set('search', query)
  }
  if (page > FIRST_PAGE) {
    params.set('page', String(page))
  }
  if (selectedId) {
    params.set('selected', selectedId)
  }
  const search = params.toString()
  const path = pagePath(journeyId, transportersPage.slug)
  return withTrail(search ? `${path}?${search}` : path, trail)
}

const selectedInListOf = (available, selectedId) => {
  const selected = selectedId
    ? available.find((record) => record.id === selectedId)
    : undefined
  return selected && { id: selected.id, name: selected.name }
}

export const listViewModel = ({
  available,
  found,
  page,
  selectedId,
  returnPath,
  hrefForPage
}) => {
  const rows = transporterRows(itemsOnPage(found, page, TRANSPORTERS_A_PAGE), {
    selectedId
  })
  return {
    page,
    selectedInList: selectedInListOf(available, selectedId),
    rows,
    tableRows: transporterTableRows(rows, { returnPath }),
    pagination: paginationLinks(
      {
        page,
        totalPages: pageCountOf(found.length, TRANSPORTERS_A_PAGE),
        labels: copy.pagination
      },
      hrefForPage
    ),
    announcement: found.length
      ? copy.resultsCount(rows.length, found.length)
      : copy.noMatches
  }
}
