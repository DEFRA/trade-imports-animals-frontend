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
    expect(copy.file.upToMaximum(15)).toBe('up to a maximum of 15 files')
    expect(copy.file.noZipFiles).toBe(
      'ZIP files are not allowed for security reasons'
    )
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
