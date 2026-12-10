import { describe, expect, it } from 'vitest'

import { deleteDocumentSummaryRows } from './summary.js'

const REFERENCE = 'GBHC1'
const DECLARATION_FILE = 'declaration.pdf'

const textsOf = (rows) => rows.map(({ key, value }) => [key.text, value.text])

describe('#deleteDocumentSummaryRows', () => {
  it('Should give the reference, type name, day/month/year date and file name in that order', () => {
    expect(
      textsOf(
        deleteDocumentSummaryRows({
          accompanyingDocumentReference: REFERENCE,
          accompanyingDocumentType: 'SELF_DECLARATION',
          accompanyingDocumentDateOfIssue: {
            day: '27',
            month: '3',
            year: '2026'
          },
          filename: DECLARATION_FILE
        })
      )
    ).toEqual([
      ['Document reference', REFERENCE],
      ['Document type', 'Self-declaration'],
      ['Date of issue', '27/3/2026'],
      ['File', DECLARATION_FILE]
    ])
  })

  it('Should give Not applicable for a document with no date of issue', () => {
    const rows = deleteDocumentSummaryRows({
      accompanyingDocumentReference: REFERENCE,
      accompanyingDocumentType: 'SELF_DECLARATION',
      filename: DECLARATION_FILE
    })

    expect(textsOf(rows)[2]).toEqual(['Date of issue', 'Not applicable'])
  })
})
