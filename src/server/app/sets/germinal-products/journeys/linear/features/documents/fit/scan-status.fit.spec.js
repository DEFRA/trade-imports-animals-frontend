import { expect, test } from '@playwright/test'
import {
  addDocument,
  documentRowFor,
  errorSummaryLinks,
  expectAddressesOpen,
  openDocuments,
  saveAndContinue,
  signIn
} from '../../../../../../../../../../fit/germinal-products-journey.js'
import { documentNamed } from '../../../../../../../../../../fit/document-entries.js'
import { copy } from '../copy/copy.en.js'

const ANNOUNCER = '#js-scan-status-announcer'
const INFECTED_FILENAME = 'virus-invoice.pdf'
const NEVER_SCANS_FILENAME = 'never-scans-invoice.pdf'

const viewFileLink = (row) => row.getByRole('link', { name: copy.viewFile })

const refreshLink = (page) =>
  page.getByRole('link', { name: copy.refreshStatus })

test.describe('germinal upload documents refused scans', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openDocuments(page)
  })

  test('flags a file found to carry a virus as Virus found, says it cannot be used and offers no View file', async ({
    page
  }) => {
    test.slow()
    const infected = documentNamed('SCAN-VIRUS-0001', INFECTED_FILENAME)
    await addDocument(page, infected)

    const row = documentRowFor(page, infected.accompanyingDocumentReference)
    await expect(row).toContainText(copy.scanTags.scanning)
    await expect(row).toContainText(copy.scanTags.virusFound)
    await expect(
      errorSummaryLinks(page, copy.errors.rejected(infected.filename))
    ).toBeVisible()
    await expect(viewFileLink(row)).toHaveCount(0)
  })

  test('announces that a file contains a virus when its scan settles while another is still scanning', async ({
    page
  }) => {
    test.slow()
    const infected = documentNamed('SCAN-VIRUS-0003', INFECTED_FILENAME)
    const stuck = documentNamed('SCAN-STUCK-0003', NEVER_SCANS_FILENAME)
    await addDocument(page, stuck)
    await addDocument(page, infected)

    await expect(
      documentRowFor(page, infected.accompanyingDocumentReference)
    ).toContainText(copy.scanTags.virusFound)
    await expect(page.locator(ANNOUNCER)).toHaveText(copy.announce.virusFound)
  })

  test('refuses Save and continue while a refused document remains, and moves on once it is removed', async ({
    page
  }) => {
    test.slow()
    const infected = documentNamed('SCAN-VIRUS-0002', INFECTED_FILENAME)
    await addDocument(page, infected)
    const row = documentRowFor(page, infected.accompanyingDocumentReference)
    await expect(row).toContainText(copy.scanTags.virusFound)

    await saveAndContinue(page).click()

    await expect(
      errorSummaryLinks(page, copy.errors.rejected(infected.filename))
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { level: 1, name: copy.title })
    ).toBeVisible()

    await row
      .getByRole('button', {
        name: `${copy.remove} ${copy.removeHidden(1)}`,
        exact: true
      })
      .click()
    await expect(row).toHaveCount(0)
    await saveAndContinue(page).click()

    await expectAddressesOpen(page)
  })

  test('lets Save and continue move on while a scan is still running', async ({
    page
  }) => {
    test.slow()
    const scanning = documentNamed('SCAN-STUCK-0001', NEVER_SCANS_FILENAME)
    await addDocument(page, scanning)
    await expect(
      documentRowFor(page, scanning.accompanyingDocumentReference)
    ).toContainText(copy.scanTags.scanning)

    await saveAndContinue(page).click()

    await expectAddressesOpen(page)
  })
})

test.describe('germinal upload documents scan status with JavaScript', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openDocuments(page)
  })

  test('settles one row as Check completed with View file and announces it, leaving the other row Scanning for virus', async ({
    page
  }) => {
    test.slow()
    const settling = documentNamed('POLL-SETTLES-0001', 'itahc-poll.pdf')
    const stuck = documentNamed('POLL-STUCK-0002', NEVER_SCANS_FILENAME)
    await addDocument(page, stuck)
    await addDocument(page, settling)

    const settlingRow = documentRowFor(
      page,
      settling.accompanyingDocumentReference
    )
    const stuckRow = documentRowFor(page, stuck.accompanyingDocumentReference)
    await expect(settlingRow).toContainText(copy.scanTags.complete)
    await expect(viewFileLink(settlingRow)).toBeVisible()
    await expect(page.locator(ANNOUNCER)).toHaveText(copy.announce.safe)
    await expect(stuckRow).toContainText(copy.scanTags.scanning)
  })
})

test.describe('germinal upload documents scan status without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openDocuments(page)
  })

  test('shows Check completed with View file and no refresh link once a refresh finds the scan finished', async ({
    page
  }) => {
    const settling = documentNamed('REFRESH-0001', 'itahc-refresh.pdf')
    await addDocument(page, settling)
    const row = documentRowFor(page, settling.accompanyingDocumentReference)
    await expect(row).toContainText(copy.scanTags.scanning)

    await refreshLink(page).click()

    await expect(row).toContainText(copy.scanTags.complete)
    await expect(viewFileLink(row)).toBeVisible()
    await expect(refreshLink(page)).toHaveCount(0)
  })

  test('shows Scanning for virus and the refresh link again on each refresh while the scan has not finished', async ({
    page
  }) => {
    const stuck = documentNamed('REFRESH-STUCK-0001', NEVER_SCANS_FILENAME)
    await addDocument(page, stuck)
    const row = documentRowFor(page, stuck.accompanyingDocumentReference)

    for (let refresh = 1; refresh <= 2; refresh++) {
      await refreshLink(page).click()

      await expect(row).toContainText(copy.scanTags.scanning)
      await expect(refreshLink(page)).toBeVisible()
    }
  })
})
