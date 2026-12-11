import { describe, expect, it } from 'vitest'

import { copyFor } from '../../../../../../../shared/copy.js'
import { documentOf } from '../../../../../../../../common/test-helpers/document-of.js'
import { deleteDocumentHref } from '../contracts/delete-document-path.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'
import { SCAN_STATUS } from '../scan/scan-poll.js'
import { useGerminalProductsSet } from '../../../../../test-support.js'
import { actionsCell, documentRows, filePath, statusCell } from './rows.js'

const copy = copyFor({ en, cy })

useGerminalProductsSet()

const JOURNEY_ID = '7f3c1f4e-9a2b-4d61-8c55-0b1d2e3f4a5b'
const UPLOAD_ID = 'c4d9e8f1-2a3b-4c5d-9e8f-1a2b3c4d5e6f'
const REFERENCE = 'ITAHC-001'

const entry = {
  uploadId: UPLOAD_ID,
  accompanyingDocumentReference: REFERENCE
}

const REQUEST = { query: {} }

const actionsCellFor = (scanStatus) =>
  actionsCell({
    request: REQUEST,
    entry,
    index: 0,
    scanStatus,
    journeyId: JOURNEY_ID
  })

const removeLinkOf = (cell) =>
  documentOf(cell.html).querySelector('a[data-remove-link]')

describe('#actionsCell', () => {
  it('Should put a gap before Remove and none after View file, so both end on the cell edge they are aligned to', () => {
    const cell = actionsCellFor(SCAN_STATUS.COMPLETE)
    const [viewFile, remove] = documentOf(cell.html).querySelectorAll('a')

    expect(cell.classes).toBe('govuk-!-text-align-right')
    expect(viewFile.getAttribute('href')).toBe(filePath(JOURNEY_ID, UPLOAD_ID))
    expect(viewFile.classList.contains('govuk-!-margin-left-3')).toBe(false)
    expect(remove.classList.contains('govuk-!-margin-left-3')).toBe(true)
  })

  it('Should link Remove to the delete page of the document', () => {
    const remove = removeLinkOf(actionsCellFor(SCAN_STATUS.PENDING))

    expect(remove.getAttribute('href')).toBe(
      deleteDocumentHref(REQUEST, JOURNEY_ID, UPLOAD_ID)
    )
  })

  it('Should name the Remove link by the document reference', () => {
    const remove = removeLinkOf(actionsCellFor(SCAN_STATUS.PENDING))

    expect(remove.textContent).toBe(`${copy.remove} ${REFERENCE}`)
  })

  it('Should offer only the Remove link while the document is still being scanned', () => {
    const links = documentOf(
      actionsCellFor(SCAN_STATUS.PENDING).html
    ).querySelectorAll('a')

    expect(links).toHaveLength(1)
    expect(links[0].hasAttribute('data-remove-link')).toBe(true)
  })

  it('Should carry the trail the request carries in the Remove link', () => {
    const cell = actionsCell({
      request: { query: { from: 'overview' } },
      entry,
      index: 0,
      scanStatus: SCAN_STATUS.PENDING,
      journeyId: JOURNEY_ID
    })

    expect(cell.html).toContain(`/${UPLOAD_ID}/delete?from=overview"`)
  })
})

describe('#statusCell', () => {
  it('Should carry the upload id and scan status the page polls by', () => {
    expect(
      statusCell(entry, SCAN_STATUS.PENDING, 'scanning').attributes
    ).toEqual({
      'data-upload-id': UPLOAD_ID,
      'data-scan-status': SCAN_STATUS.PENDING,
      'data-tag-key': 'scanning'
    })
  })
})

describe('#documentRows', () => {
  it('Should tag a document the scan refused for a reason the page has no wording for as Rejected, with a Remove link named by the reference and no View file', () => {
    const [row] = documentRows(
      REQUEST,
      [
        {
          index: 0,
          entry: {
            ...entry,
            accompanyingDocumentType: 'ITAHC',
            accompanyingDocumentDateOfIssue: {
              day: '3',
              month: '1',
              year: '2026'
            },
            filename: 'certificate.pdf'
          },
          scanStatus: SCAN_STATUS.REJECTED,
          rejectionReason: 'FILE_QUARANTINED'
        }
      ],
      JOURNEY_ID
    )

    const [, , , statusTag, actions] = row
    expect(statusTag.html).toContain(
      `<strong class="govuk-tag govuk-tag--red">${copy.scanTags.rejected}</strong>`
    )
    const links = documentOf(actions.html).querySelectorAll('a')
    expect(links).toHaveLength(1)
    expect(links[0].textContent).toBe(`${copy.remove} ${REFERENCE}`)
    expect(links[0].hasAttribute('data-remove-link')).toBe(true)
  })
})
