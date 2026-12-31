import { describe, expect, it } from 'vitest'

import { atDocumentCapacity } from './max-documents.js'

const documentsAdded = (count) => Array.from({ length: count }, () => ({}))

describe('#atDocumentCapacity', () => {
  it('Should accept a third document under the cap of fifteen', () => {
    expect(atDocumentCapacity(documentsAdded(2))).toBe(false)
  })

  it('Should refuse another document once fifteen are added', () => {
    expect(atDocumentCapacity(documentsAdded(15))).toBe(true)
  })
})
