import * as state from '../../../engine/index.js'
import { changeAction, editableActions } from '../rows/change-link.js'
import { row } from '../rows/summary-row.js'
import { dateText } from '../rows/value-text.js'

/**
 * The documents cards of a set's review.
 *
 * @param {object} binding
 * @param {object} binding.copy - the set's review copy.
 * @param {object} binding.documentsCopy - the set's documents copy, for the document type labels.
 * @param {object} binding.documentsPage - the page that collects the documents.
 * @returns {Function} `({ journeyId, changeLinkTrail, answers, evaluation, readOnly }) =>
 * object[]`, one card per uploaded document in upload order, or a single
 * "not applicable" card when nothing is uploaded. Unless read-only, each card
 * has a Change action to the documents page.
 */
export const documentCardsOf = ({ copy, documentsCopy, documentsPage }) => {
  const documentCard = ({ changeContext, readOnly, number, rows }) => ({
    id: 'documents',
    title: copy.documentN(number),
    ...editableActions({
      readOnly,
      actions: changeAction(
        changeContext,
        documentsPage.slug,
        copy.hidden.document(number)
      )
    }),
    rows
  })

  const documentRows = (entry) => [
    row(copy.rows.documentReference, entry.accompanyingDocumentReference),
    row(
      copy.rows.documentType,
      documentsCopy.types[entry.accompanyingDocumentType]
    ),
    row(copy.rows.dateOfIssue, dateText(entry.accompanyingDocumentDateOfIssue)),
    row(copy.rows.attachment, entry.filename)
  ]

  return ({ journeyId, changeLinkTrail, answers, evaluation, readOnly }) => {
    const changeContext = { journeyId, changeLinkTrail }
    const documents = state.collectionView(answers, ['documents'], evaluation)
    if (documents.length === 0) {
      return [
        documentCard({
          changeContext,
          readOnly,
          number: 1,
          rows: [row(copy.rows.documentReference, null)]
        })
      ]
    }
    return documents.map(({ index, entry }) =>
      documentCard({
        changeContext,
        readOnly,
        number: index + 1,
        rows: documentRows(entry)
      })
    )
  }
}
