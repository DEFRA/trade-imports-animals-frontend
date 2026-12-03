import { organisationIdOf } from '../../../common/helpers/organisation-id.js'
import { commit, DELETED } from '../../engine/index.js'
import { listKnownJourneys, startJourney } from '../../engine/journey.js'
import { journeyEntryPage } from '../../flow/journey-flow.js'
import { createPath, dashboardPath, pagePath } from '../paths.js'
import { FIRST_PAGE, pageAskedFor } from '../paging.js'
import { currentSetId } from '../set-context.js'
import { sharedCopy, withTrail } from '../kit.js'
import {
  buildHomeListQueryString,
  buildPageResultsRangeLabel,
  buildPaginationLinks,
  normalizePageNumber,
  parseNotificationSort
} from './notification-helper.js'
import { toRow } from './row.js'
import { sortOptions } from './sort-options.js'

export const NOTIFICATION_LIST_VIEW = 'shared/notification-list/template'

const parseReferenceNumber = (value) => {
  if (typeof value !== 'string') {
    return undefined
  }
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

const deletionBannerFor = (query) => {
  if (query?.deleted !== '1') {
    return null
  }
  const { successTitle, successBody } = sharedCopy.notificationActions.delete
  return { titleText: successTitle, text: successBody }
}

/**
 * The list's view context for the active set: the notifications the request
 * asks for, with their paging, search, sort and deletion banner.
 *
 * @param {object} request - the list request.
 * @param {object} listCopy - the set's list copy, holding `pagination` and
 * `search.noResults`.
 * @returns {Promise<object>} the context the list template renders.
 */
export const notificationListContext = async (request, listCopy) => {
  const requestedPage = pageAskedFor(request.query?.page) ?? FIRST_PAGE
  const sort = parseNotificationSort(request.query?.sort)
  const referenceNumber = parseReferenceNumber(request.query?.referenceNumber)
  const listed = await listKnownJourneys(request, {
    page: requestedPage,
    sort,
    referenceNumber
  })
  const currentPage = normalizePageNumber(listed.page, listed.totalPages)
  const rows = listed.rows.filter((journey) => journey.status !== DELETED)
  const pagination = {
    page: currentPage,
    size: listed.size,
    totalElements: listed.totalElements,
    totalPages: listed.totalPages
  }

  return {
    startAction: createPath(),
    listAction: dashboardPath(),
    notificationRows: await Promise.all(rows.map(toRow)),
    resultsLabel: buildPageResultsRangeLabel(
      pagination,
      rows.length,
      referenceNumber
        ? { ...listCopy.pagination.results, none: listCopy.search.noResults }
        : listCopy.pagination.results
    ),
    pagination: buildPaginationLinks(
      pagination,
      dashboardPath(),
      sort,
      listCopy.pagination,
      referenceNumber
    ),
    currentPage,
    sort,
    referenceNumber: referenceNumber ?? '',
    sortOptions: sortOptions(),
    listQuerySuffix: buildHomeListQueryString({
      page: currentPage,
      sort,
      referenceNumber
    }),
    successBanner: deletionBannerFor(request.query)
  }
}

/**
 * Starts a notification and redirects to the active set's entry page.
 *
 * @param {object} request - the request starting the notification.
 * @param {object} h - the response toolkit.
 * @param {{ startPlace: string, openingAnswers?: object }} options - where the
 * trader started, carried on the redirect as the first place of the trail, and
 * the answers the new notification is opened holding, if any.
 * @returns {Promise<object>} the redirect response.
 */
export const openNewNotification = async (
  request,
  h,
  { startPlace, openingAnswers = {} }
) => {
  const journey = await startJourney(request, h)
  const openingAnswerNames = Object.keys(openingAnswers)
  if (openingAnswerNames.length > 0) {
    await commit(request, h, openingAnswers)
  }
  request.logger.info(
    {
      setId: currentSetId(),
      journeyId: journey.journeyId,
      startPlace,
      organisationId: organisationIdOf(request),
      openingAnswerNames
    },
    'New notification opened'
  )
  return h.redirect(
    withTrail(pagePath(journey.journeyId, journeyEntryPage().slug), [
      startPlace
    ])
  )
}
