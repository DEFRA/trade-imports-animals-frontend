import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../../engine/copy-test-support.js'
import { copy } from './copy.en.js'
import { copy as cy } from './copy.cy.js'

describe('delete-document copy module', () => {
  itHoldsCopyAtEveryLeaf(copy, cy)

  it('Should ask whether to delete the document and warn the deletion cannot be undone', () => {
    expect(copy.title).toBe('Delete this document?')
    expect(copy.inset).toBe(
      'This will remove the document from this notification.'
    )
    expect(copy.warning).toBe('This action cannot be undone.')
    expect(copy.confirmButton).toBe('Yes, delete')
    expect(copy.noLink).toBe('No, cancel')
  })

  it('Should label the four rows of the summary', () => {
    expect([
      copy.referenceLabel,
      copy.typeLabel,
      copy.dateOfIssueLabel,
      copy.fileLabel
    ]).toEqual(['Document reference', 'Document type', 'Date of issue', 'File'])
  })
})
