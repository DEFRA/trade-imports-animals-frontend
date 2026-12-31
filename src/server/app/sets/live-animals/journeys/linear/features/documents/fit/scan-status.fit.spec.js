import { expect, test } from '@playwright/test'

import {
  addDocument,
  documentNamed,
  documentRowFor,
  errorSummaryLinks,
  expectNoSeriousOrCriticalViolations,
  expectOverview,
  expectStackedOnSameRightEdge,
  openDocuments,
  removeDocument,
  removeButtonIn,
  PHONE_VIEWPORT,
  saveAndContinue,
  saveAndReturnToHub,
  signIn,
  openFromOverviewRow
} from '../../../../../fit/journey.js'
import { copy } from '../copy/copy.en.js'
import { copy as hubCopy } from '../../hub/copy/copy.en.js'
import { SCAN_STATUS } from '../scan/scan-poll.js'

test.describe('document scan-status rendering', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openDocuments(page)
  })

  test('a document still being scanned does not hold Save and return to overview, and settles when the trader comes back', async ({
    page
  }) => {
    test.slow()
    const uploadedDocument = documentNamed('SCAN-SAFE-0001', 'itahc-scan.pdf')
    await addDocument(page, uploadedDocument)
    const row = documentRowFor(
      page,
      uploadedDocument.accompanyingDocumentReference
    )
    const statusCell = row.locator('[data-upload-id]')
    await expect(statusCell).toHaveAttribute(
      'data-scan-status',
      SCAN_STATUS.PENDING
    )
    await expect(row).toContainText(copy.scanTags.scanning)
    await expect(statusCell).toContainText(
      copy.scanStatusHidden(uploadedDocument.accompanyingDocumentReference)
    )

    await saveAndReturnToHub(page).click()
    await expectOverview(page)

    await openFromOverviewRow(page, hubCopy.rows.documents.title)
    const reopenedRow = documentRowFor(
      page,
      uploadedDocument.accompanyingDocumentReference
    )
    const reopenedStatusCell = reopenedRow.locator('[data-upload-id]')
    await expect(reopenedRow).toContainText(copy.scanTags.complete)
    await expect(reopenedStatusCell).toHaveAttribute(
      'data-scan-status',
      SCAN_STATUS.COMPLETE
    )
    await expect(reopenedStatusCell).toContainText(
      copy.scanStatusHidden(uploadedDocument.accompanyingDocumentReference)
    )
    await expect(
      reopenedRow.getByRole('link', {
        name: `${copy.viewFile} ${copy.viewFileHidden(1)}`
      })
    ).toBeVisible()
  })

  test('a document still being scanned does not hold Save and continue', async ({
    page
  }) => {
    test.slow()
    const scanning = documentNamed('SCAN-STUCK-0001', 'never-scans-invoice.pdf')
    await addDocument(page, scanning)
    await expect(
      documentRowFor(page, scanning.accompanyingDocumentReference)
    ).toContainText(copy.scanTags.scanning)

    await saveAndContinue(page).click()

    await expect(
      page.getByRole('heading', { name: 'Consignment addresses' })
    ).toBeVisible()
  })

  test('names the virus a rejected document was refused for, until it is removed', async ({
    page
  }) => {
    test.slow()
    const uploadedDocument = documentNamed(
      'SCAN-VIRUS-0001',
      'virus-invoice.pdf'
    )
    await addDocument(page, uploadedDocument)
    const row = documentRowFor(
      page,
      uploadedDocument.accompanyingDocumentReference
    )
    await expect(row).toContainText(copy.scanTags.scanning)
    await expect(row).toContainText(copy.scanTags.virusFound)
    await expect(
      errorSummaryLinks(page, copy.errors.rejected(uploadedDocument.filename))
    ).toBeVisible()
    await expect(row.getByRole('link', { name: copy.viewFile })).toHaveCount(0)

    await saveAndContinue(page).click()
    await expect(
      errorSummaryLinks(page, copy.errors.rejected(uploadedDocument.filename))
    ).toBeVisible()
    await removeDocument(page, 1)
    await expect(row).toHaveCount(0)
    await saveAndReturnToHub(page).click()
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()
  })

  test('the settled scan-status table has no serious or critical axe violations', async ({
    page
  }) => {
    test.slow()
    const uploadedDocument = documentNamed('SCAN-AXE-0001', 'itahc-axe.pdf')
    await addDocument(page, uploadedDocument)
    await expect(
      documentRowFor(page, uploadedDocument.accompanyingDocumentReference)
    ).toContainText(copy.scanTags.complete)

    await expectNoSeriousOrCriticalViolations(page, 'Documents, scan complete')
  })
})

test.describe('document scan-status polling', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openDocuments(page)
  })

  test('updates one settled row in place, announces it, leaves a still-pending row alone and lines up the actions it rebuilds', async ({
    page
  }) => {
    test.slow()
    const settling = documentNamed('POLL-SETTLES-0001', 'itahc-poll.pdf')
    const stuck = documentNamed('POLL-STUCK-0002', 'never-scans-invoice.pdf')
    await addDocument(page, settling)
    await addDocument(page, stuck)

    const settlingRow = documentRowFor(
      page,
      settling.accompanyingDocumentReference
    )
    const stuckRow = documentRowFor(page, stuck.accompanyingDocumentReference)
    await expect(settlingRow).toContainText(copy.scanTags.scanning)
    await expect(settlingRow).toContainText(copy.scanTags.complete)
    await expect(stuckRow).toContainText(copy.scanTags.scanning)
    await expect(
      settlingRow.getByRole('link', {
        name: `${copy.viewFile} ${copy.viewFileHidden(1)}`
      })
    ).toBeVisible()
    await expect(page.locator('#js-scan-status-announcer')).toHaveText(
      copy.announce.safe
    )

    await page.setViewportSize(PHONE_VIEWPORT)
    const settledActions = settlingRow.getByRole('cell').last()
    await expectStackedOnSameRightEdge(
      settledActions.getByRole('link', { name: copy.viewFile }),
      removeButtonIn(settledActions, 1),
      'View file and Remove on a row the client rebuilt'
    )
  })
})
