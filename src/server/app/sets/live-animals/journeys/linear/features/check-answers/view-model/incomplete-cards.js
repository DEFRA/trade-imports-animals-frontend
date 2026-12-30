import {
  rowReady,
  rowStatus
} from '../../../../../../../flow/section-status.js'
import { taskRowOfId } from '../../../../../../../flow/journey-flow.js'
import { copyFor } from '../../../../../../../shared/copy.js'
import { animalIdentificationPage } from '../../commodities/page.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'
import { pageHrefWithTrail } from './rows/change-link.js'
import { missingCell } from './rows/value-text.js'
import { speciesBlockHref } from './species-errors.js'

const copy = copyFor({ en, cy })

/**
 * The review page's error summary entries in page order, each with the task
 * rows whose answers it covers. An entry links to the anchor of the card it
 * names, or, when it carries a `page`, to that page.
 */
export const REVIEW_ENTRIES = [
  { id: 'originOfImport', anchor: 'origin-of-import', rows: ['origin'] },
  {
    id: 'whatAreYouImporting',
    anchor: 'what-are-you-importing',
    rows: ['commodities']
  },
  {
    id: 'mainImportReason',
    anchor: 'main-import-reason',
    rows: ['importReason']
  },
  {
    id: 'commodityDetails',
    anchor: 'commodity-details',
    fallbackAnchor: 'description-of-the-goods',
    rows: ['consignmentDetails']
  },
  {
    id: 'animalIdentification',
    page: animalIdentificationPage,
    rows: ['animalIdentification']
  },
  {
    id: 'additionalDetails',
    anchor: 'additional-details',
    rows: ['additionalDetails']
  },
  {
    id: 'arrivalDetails',
    anchor: 'arrival-details',
    rows: ['arrivalDetails', 'transitCountries']
  },
  {
    id: 'transportDetails',
    anchor: 'transport-details',
    rows: ['transporter']
  },
  { id: 'documents', anchor: 'documents', rows: ['documents'] },
  {
    id: 'consignmentAddresses',
    anchor: 'addresses',
    rows: ['addresses']
  }
]

const entryById = new Map(REVIEW_ENTRIES.map((entry) => [entry.id, entry]))

const entryUnfinished = (entry, answers, scope, evaluation) =>
  entry.rows.some(
    (rowId) =>
      !rowReady(
        rowStatus(taskRowOfId(rowId), answers, scope.inScope, evaluation)
      )
  )

/**
 * The review entries that still have answers outstanding, in page order.
 *
 * @param {object} answers - the nested answer POJO.
 * @param {object} scope - the request scope (`inScope` is the pathKey Set).
 * @param {object} evaluation - the request-level evaluator result.
 * @returns {object} map of entry id to message. Empty means nothing is missing.
 */
export const incompleteEntryErrors = (answers, scope, evaluation) =>
  Object.fromEntries(
    REVIEW_ENTRIES.filter((entry) =>
      entryUnfinished(entry, answers, scope, evaluation)
    ).map((entry) => [entry.id, copy.errors.entries[entry.id]])
  )

export const reviewCardAnchor = (id) => entryById.get(id).anchor

const anchorHref = (entry, pageAnchors) =>
  pageAnchors.has(entry.anchor) || !entry.fallbackAnchor
    ? `#${entry.anchor}`
    : `#${entry.fallbackAnchor}`

/**
 * Where a review error key links: the entry's page with the review trail, the
 * in-page anchor of its card, or the anchor of a species block.
 *
 * @param {string} key - the error key.
 * @param {{ pageAnchors: Set<string>, changeContext: { journeyId: string, changeLinkTrail: string[] } }} context -
 * the anchors the page carries, and the journey and trail a page link carries.
 * @returns {string|undefined} the href, or undefined for an unknown key.
 */
export const reviewErrorHref = (key, { pageAnchors, changeContext }) => {
  const entry = entryById.get(key)
  if (!entry) {
    return speciesBlockHref(key)
  }
  return entry.page
    ? pageHrefWithTrail(changeContext, entry.page.slug)
    : anchorHref(entry, pageAnchors)
}

const isEmptyRow = (row) => row.value?.empty === true

const blankEmptyRows = (rows) =>
  Array.isArray(rows)
    ? rows.map((row) =>
        isEmptyRow(row) ? { ...row, value: missingCell() } : row
      )
    : rows

const blankEmptyValues = (card) => ({
  ...card,
  rows: blankEmptyRows(card.rows),
  ...(Array.isArray(card.groups)
    ? {
        groups: card.groups.map((group) => ({
          ...group,
          rows: blankEmptyRows(group.rows)
        }))
      }
    : {})
})

const decorateCard = (card, cardErrors, { carriesAnchor }) => {
  const known = entryById.get(card.id)
  if (!known) {
    return card
  }
  const decorated = {
    ...card,
    ...(carriesAnchor ? { anchor: known.anchor } : {}),
    error: cardErrors[card.id] ?? null
  }
  return decorated.error ? blankEmptyValues(decorated) : decorated
}

/**
 * Give each card with a known id that id's message when it is unfinished, and
 * the first card of each id the anchor the error summary links to.
 *
 * @param {object[]} sections - the review sections, in page order.
 * @param {object} [cardErrors] - map of card id to message.
 * @returns {object[]} the sections with their cards decorated.
 */
export const withCardErrors = (sections, cardErrors = {}) => {
  const anchored = new Set()
  return sections.map((section) => ({
    ...section,
    cards: section.cards.map((card) => {
      const carriesAnchor = !anchored.has(card.id)
      anchored.add(card.id)
      return decorateCard(card, cardErrors, { carriesAnchor })
    })
  }))
}
