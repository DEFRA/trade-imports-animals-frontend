import { pagePath, pageRoutePath } from '../../../../../../../shared/paths.js'
import * as kit from '../../../../../../../shared/kit.js'
import { documentsPage } from '../page.js'
import { deleteDocumentPage } from '../delete/page.js'

const pathBelowDocuments = (uploadId) =>
  `${documentsPage.slug}/${uploadId}/${deleteDocumentPage.slug}`

export const deleteDocumentRoutePath = () =>
  pageRoutePath(pathBelowDocuments('{uploadId}'))

/**
 * The page that asks for confirmation before a document is deleted, carrying the trail the request carries.
 *
 * @param {object} request - the request being handled
 * @param {string} journeyId - the notification being worked on
 * @param {string} uploadId - the upload of the document to delete
 * @returns {string} the page's path
 */
export const deleteDocumentHref = (request, journeyId, uploadId) =>
  kit.carryTrail(request, pagePath(journeyId, pathBelowDocuments(uploadId)))
