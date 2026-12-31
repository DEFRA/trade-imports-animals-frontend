import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { copy } from './copy.en.js'
import { copy as copyCy } from './copy.cy.js'

describe('germinal documents #copy', () => {
  itHoldsCopyAtEveryLeaf(copy, copyCy, ['sample', 'sample'])

  it('Should title the page and name the four file rules in English and Welsh', () => {
    expect(copy.title).toBe('Upload documents')
    expect(copyCy.title).not.toBe(copy.title)
    expect(copy.file.mustBe).toBe('Your file must be:')
    expect(copy.file.smallerThan('50MB')).toBe(
      'files that are smaller than 50MB'
    )
    expect(copy.file.allowedTypes('PDF, DOC')).toBe('PDF, DOC')
    expect(copy.file.upToMaximum(15)).toBe('up to a maximum of 15 files')
    expect(copy.file.noZipFiles).toBe(
      'ZIP files are not allowed for security reasons'
    )
    expect(copyCy.file.smallerThan('50MB')).toBe('yn llai na 50MB')
    expect(copyCy.file.allowedTypes('PDF, DOC')).toBe('yn PDF, DOC')
    expect(copyCy.file.upToMaximum(15)).toBe('hyd at uchafswm o 15 ffeil')
    expect(copyCy.file.noZipFiles).toBe(
      'Ni chaniateir ffeiliau ZIP am resymau diogelwch'
    )
  })

  it('Should open the guidance by naming the ITAHC, then lead into the other documents and the additional documents expander', () => {
    const { guidance } = copy
    expect(guidance.intro).toBe(
      'You must attach an ITAHC if this consignment requires one. If you do not have it now, you can add it later. All documents should be uploaded before the consignment arrives at the UK port. Documents must be in English and you must upload all pages.'
    )
    expect(guidance.otherDocumentsLead).toBe(
      'Other documents you may need to attach include:'
    )
    expect(guidance.otherDocuments).toEqual([
      'import licences or authorisations',
      'commercial documents or invoices'
    ])
    expect(guidance.additional.summary).toBe(
      'Check which additional documents you must upload'
    )
  })

  it('Should name each document to remove by its place in the list, in both locales', () => {
    expect(copy.removeHidden(1)).toBe('document 1')
    expect(copyCy.removeHidden(1)).toBe('dogfen 1')
  })

  it('Should list the thirteen document types in the order the page offers them', () => {
    expect(Object.values(copy.types)).toEqual([
      'ITAHC (Intra Trade Animal Health Certificate)',
      'Other veterinary certificate / veterinary declaration',
      'Self-declaration',
      'Journey log',
      'Import permit / authorisation',
      'CITES permit/certificate',
      'Air waybill',
      'Sea waybill',
      'Rail waybill',
      'Bill of lading',
      'Commercial invoice',
      'Packing list / species list',
      'Other supporting documents'
    ])
  })
})
