import { describe, expect, it } from 'vitest'

import { copyFor } from '../../../../../../../shared/copy.js'
import { removeActionFor } from '../contracts/remove-action.js'
import { copy as en } from '../copy/copy.en.js'
import { copy as cy } from '../copy/copy.cy.js'
import { SCAN_STATUS } from '../scan/scan-poll.js'
import { useGerminalProductsSet } from '../../../../../test-support.js'
import { actionsCell, documentRows, filePath, statusCell } from './rows.js'

const copy = copyFor({ en, cy })

useGerminalProductsSet()

const JOURNEY_ID = '7f3c1f4e-9a2b-4d61-8c55-0b1d2e3f4a5b'
const UPLOAD_ID = 'c4d9e8f1-2a3b-4c5d-9e8f-1a2b3c4d5e6f'

const entry = {
  uploadId: UPLOAD_ID,
  accompanyingDocumentReference: 'ITAHC-001'
}

const actionsCellFor = (scanStatus) =>
  actionsCell({ entry, index: 0, scanStatus, journeyId: JOURNEY_ID })

const removeButtonHtml =
  '<button type="submit" class="govuk-link app-link-button govuk-!-margin-left-3" name="action" ' +
  `value="${removeActionFor(UPLOAD_ID)}">` +
  `${copy.remove}<span class="govuk-visually-hidden"> ${copy.removeHidden(1)}</span></button>`

describe('#actionsCell', () => {
  it('Should follow View file with a Remove button named for the document’s place in the list, with a gap between them', () => {
    const cell = actionsCellFor(SCAN_STATUS.COMPLETE)

    expect(cell.classes).toBe('govuk-!-text-align-right')
    expect(cell.html).toBe(
      `<a class="govuk-link" href="${filePath(JOURNEY_ID, UPLOAD_ID)}">` +
        `${copy.viewFile}<span class="govuk-visually-hidden"> ${copy.viewFileHidden(1)}</span></a>` +
        removeButtonHtml
    )
  })

  it('Should offer only the Remove button while the document is still being scanned', () => {
    expect(actionsCellFor(SCAN_STATUS.PENDING).html).toBe(removeButtonHtml)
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
  it('Should tag a document the scan refused for a reason the page has no wording for as Rejected, with a Remove button and no View file', () => {
    const [row] = documentRows(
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
    expect(actions.html).toBe(removeButtonHtml)
  })
})
