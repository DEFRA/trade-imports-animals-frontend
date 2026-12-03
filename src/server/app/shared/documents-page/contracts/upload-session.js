import { randomUUID } from 'node:crypto'
import { pagePath } from '../../paths.js'
import * as kit from '../../kit.js'

export const RETURNED_HANDLE_QUERY = 'upload'

export const OPEN_SESSION_KEY = 'uploadSession'

const CORRELATION_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

export const newCorrelationId = () => randomUUID()

/**
 * The documents page for a notification, carrying the trail the request carries.
 *
 * @param {object} request - the request being handled
 * @param {string} journeyId - the notification being worked on
 * @param {object} page - the set's documents page
 * @returns {string} the page's path
 */
export const documentsPageHref = (request, journeyId, page) =>
  kit.carryTrail(request, pagePath(journeyId, page.slug))

/**
 * Where the upload service returns the browser once it has the file.
 *
 * @param {object} request - the request the page is being rendered for
 * @param {string} journeyId - the notification being worked on
 * @param {string} correlationId - the handle the returning request is recognised by
 * @param {object} page - the set's documents page
 * @returns {string} the path to return to
 */
export const returnPath = (request, journeyId, correlationId, page) => {
  const base = documentsPageHref(request, journeyId, page)
  const separator = base.includes('?') ? '&' : '?'
  return `${base}${separator}${RETURNED_HANDLE_QUERY}=${correlationId}`
}

/**
 * Whether a value is a handle of the UUID shape `newCorrelationId` mints. A separator, a dot
 * segment or an encoded one is no handle this module ever issued, so it is answered as no handle
 * at all.
 *
 * @param {*} value - the value a browser supplied
 * @returns {boolean} whether it is a handle of that shape
 */
export const isCorrelationHandle = (value) =>
  typeof value === 'string' && CORRELATION_ID_PATTERN.test(value)

/**
 * The handle a returning request is recognised by.
 *
 * @param {object} request - the returning request
 * @returns {string|undefined} the handle, or nothing when the query carries no handle of that shape
 */
export const returnedCorrelationId = (request) => {
  const returned = request.query?.[RETURNED_HANDLE_QUERY]
  return isCorrelationHandle(returned) ? returned : undefined
}

/**
 * The handle of the session the page view being re-rendered already opened.
 *
 * @param {object} request - the request being handled
 * @returns {string|undefined} the handle, or nothing when the request carries no handle of that
 *   shape
 */
export const carriedCorrelationId = (request) => {
  const carried =
    request.payload?.[OPEN_SESSION_KEY] ?? request.query?.[OPEN_SESSION_KEY]
  return isCorrelationHandle(carried) ? carried : undefined
}
