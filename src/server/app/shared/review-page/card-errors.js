import { rowReady, rowStatus } from '../../flow/section-status.js'
import { taskRowOfId } from '../../flow/journey-flow.js'
import { missingCell } from './rows/value-text.js'

const SPECIES_KEY_PREFIX = 'species:'

export const speciesErrorKey = (lineIndex) =>
  `${SPECIES_KEY_PREFIX}${lineIndex}`

export const speciesBlockAnchor = (lineIndex) => `species-block-${lineIndex}`

const speciesBlockHref = (key) =>
  key.startsWith(SPECIES_KEY_PREFIX)
    ? `#${speciesBlockAnchor(key.slice(SPECIES_KEY_PREFIX.length))}`
    : undefined

const cardOfId = (cards, id) => cards.find((card) => card.id === id)

const cardUnfinished = (card, answers, scope, evaluation) =>
  card.rows.some(
    (rowId) =>
      !rowReady(
        rowStatus(taskRowOfId(rowId), answers, scope.inScope, evaluation)
      )
  )

/**
 * The ids of every anchor the review page renders: sections, cards and
 * species blocks.
 *
 * @param {object[]} sections - the review sections, in page order.
 * @returns {Set<string>} the anchors.
 */
export const anchorsOf = (sections) =>
  new Set(
    sections.flatMap((section) => [
      section.anchor,
      ...section.cards.flatMap((card) => [
        card.anchor,
        ...(card.speciesBlocks ?? []).map((block) => block.anchor)
      ])
    ])
  )

/**
 * The cards that still have answers outstanding, in page order.
 *
 * @param {{ id: string, rows: string[] }[]} cards - the set's review cards.
 * @param {object} messages - card id to the message an unfinished card shows.
 * @param {object} answers - the nested answer POJO.
 * @param {object} scope - the request scope (`inScope` is the pathKey Set).
 * @param {object} evaluation - the request-level evaluator result.
 * @returns {object} map of card id to message. Empty means nothing is missing.
 */
export const unfinishedCardErrors = (
  cards,
  messages,
  answers,
  scope,
  evaluation
) =>
  Object.fromEntries(
    cards
      .filter((card) => cardUnfinished(card, answers, scope, evaluation))
      .map((card) => [card.id, messages[card.id]])
  )

export const cardAnchorOf = (cards, id) => cardOfId(cards, id).anchor

const cardHref = (card, pageAnchors) =>
  pageAnchors.has(card.anchor) || !card.fallbackAnchor
    ? `#${card.anchor}`
    : `#${card.fallbackAnchor}`

/**
 * The in-page anchor for a review error key.
 *
 * @returns {string | undefined} the href, or undefined for an unknown key.
 */
export const errorAnchorHref = (cards, key, pageAnchors) => {
  const card = cardOfId(cards, key)
  return card ? cardHref(card, pageAnchors) : speciesBlockHref(key)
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

const decorateCard = (cards, card, cardErrors, { carriesAnchor }) => {
  const known = cardOfId(cards, card.id)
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
 * @param {{ id: string, anchor: string }[]} cards - the set's review cards.
 * @param {object[]} sections - the review sections, in page order.
 * @param {object} [cardErrors] - map of card id to message.
 * @returns {object[]} the sections with their cards decorated.
 */
export const decorateWithCardErrors = (cards, sections, cardErrors = {}) => {
  const anchored = new Set()
  return sections.map((section) => ({
    ...section,
    cards: section.cards.map((card) => {
      const carriesAnchor = !anchored.has(card.id)
      anchored.add(card.id)
      return decorateCard(cards, card, cardErrors, { carriesAnchor })
    })
  }))
}
