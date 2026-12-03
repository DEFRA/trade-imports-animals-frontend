import { describe, expect, it } from 'vitest'

import { atDocumentCapacity } from './max-documents.js'

const documentsAdded = (count) => Array.from({ length: count }, () => ({}))

describe('#atDocumentCapacity', () => {
  it('Should refuse a third document once the cap given is two', () => {
    expect(atDocumentCapacity(documentsAdded(1), 2)).toBe(false)
    expect(atDocumentCapacity(documentsAdded(2), 2)).toBe(true)
  })

  it('Should accept a third document under a cap of fifteen', () => {
    expect(atDocumentCapacity(documentsAdded(2), 15)).toBe(false)
    expect(atDocumentCapacity(documentsAdded(15), 15)).toBe(true)
  })
})
