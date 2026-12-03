/**
 * An ITAHC entry for the documents page, with the reference and file name the
 * test chooses.
 *
 * @param {string} reference
 * @param {string} filename
 * @returns {{ accompanyingDocumentReference: string, accompanyingDocumentType: string, accompanyingDocumentDateOfIssue: { day: string, month: string, year: string }, filename: string }}
 */
export const documentNamed = (reference, filename) => ({
  accompanyingDocumentReference: reference,
  accompanyingDocumentType: 'ITAHC',
  accompanyingDocumentDateOfIssue: { day: '3', month: '1', year: '2026' },
  filename
})
