import { expect, test } from '@playwright/test'

import {
  addDocument,
  backLink,
  confirmDeleteDocument,
  documentNamed,
  documentRowFor,
  expectNoSeriousOrCriticalViolations,
  journeyUrl,
  openDeleteDocument,
  openDocumentsFromOverview,
  openDocuments,
  removeLinkFor,
  signIn,
  withinTwoThirdsColumn
} from '../../../../../fit/journey.js'
import { withTrail } from '../../../../../../../shared/kit.js'
import { REVIEW_SLUG } from '../../check-answers/page.js'
import { documentsPage } from '../page.js'
import { copy } from '../copy/copy.en.js'
import { copy as reviewCopy } from '../../check-answers/copy/copy.en.js'
import { copy as deleteCopy } from '../delete/copy/copy.en.js'
import { copy as overviewCopy } from '../../hub/copy/copy.en.js'

const HTTP_NOT_FOUND = 404
const BROWSER_TITLE = `${deleteCopy.title} - Import notification service - GOV.UK`

const uploadedDocument = documentNamed('ITAHC-001', 'itahc-delete.pdf')
const reference = uploadedDocument.accompanyingDocumentReference

const uploadedDocumentRow = async (page) => {
  await addDocument(page, uploadedDocument)
  const row = documentRowFor(page, reference)
  await expect(row).toContainText(copy.scanTags.complete)
  return row
}

const cancelLink = (page) => page.getByRole('link', { name: deleteCopy.noLink })

const deleteButton = (page) =>
  page.getByRole('button', { name: deleteCopy.confirmButton })

const expectAddFormEmpty = async (page) => {
  await expect(page.getByLabel(copy.reference.label)).toHaveValue('')
}

const expectDocumentsPageWithDocumentListed = async (page) => {
  await expect(
    page.getByRole('heading', { name: copy.title, level: 1 })
  ).toBeVisible()
  await expect(documentRowFor(page, reference)).toBeVisible()
}

test.describe('delete document page', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openDocuments(page)
  })

  test('names the Remove link by the reference, while the document is scanned and after', async ({
    page
  }) => {
    test.slow()
    await addDocument(page, uploadedDocument)
    const row = documentRowFor(page, reference)
    await expect(row).toContainText(copy.scanTags.scanning)
    await expect(removeLinkFor(page, reference)).toBeVisible()
    await expect(row).toContainText(copy.scanTags.complete)
    await expect(removeLinkFor(page, reference)).toBeVisible()
  })

  test('shows the document being deleted with the warning, the Yes, delete button and the No, cancel link in the two-thirds journey layout', async ({
    page
  }) => {
    test.slow()
    await uploadedDocumentRow(page)
    await openDeleteDocument(page, reference)

    await expect(page).toHaveTitle(BROWSER_TITLE)
    const heading = page.getByRole('heading', {
      name: deleteCopy.title,
      level: 1
    })
    await expect(withinTwoThirdsColumn(heading)).toHaveCount(1)
    await expect(page.getByText(deleteCopy.inset)).toBeVisible()
    await expect(page.locator('.govuk-summary-list__key')).toHaveText([
      deleteCopy.referenceLabel,
      deleteCopy.typeLabel,
      deleteCopy.dateOfIssueLabel,
      deleteCopy.fileLabel
    ])
    await expect(page.locator('.govuk-summary-list__value')).toHaveText([
      reference,
      copy.types.ITAHC,
      '3/1/2026',
      uploadedDocument.filename
    ])
    await expect(page.locator('.govuk-summary-list__actions')).toHaveCount(0)
    await expect(page.getByText(deleteCopy.warning)).toBeVisible()
    await expect(
      page.locator('.govuk-button-group .govuk-button--warning')
    ).toHaveText(deleteCopy.confirmButton)
    await expect(
      page.locator('.govuk-button-group').getByRole('link', {
        name: deleteCopy.noLink
      })
    ).toBeVisible()
    await expect(
      page.locator('.govuk-caption-l, .govuk-caption-m')
    ).toHaveCount(0)
    await expect(page.locator('.app-journey-strip')).toHaveCount(0)
  })

  test('has no serious or critical axe violations as it opens', async ({
    page
  }) => {
    test.slow()
    await uploadedDocumentRow(page)
    await openDeleteDocument(page, reference)

    await expectNoSeriousOrCriticalViolations(page, 'Delete this document')
  })

  test('No, cancel and Back each return to the documents page with the document listed and an empty add form, even after a reference was typed', async ({
    page
  }) => {
    test.slow()
    await uploadedDocumentRow(page)
    await page.getByLabel(copy.reference.label).fill('TYPED-BEFORE-REMOVE')

    await openDeleteDocument(page, reference)
    await cancelLink(page).click()
    await expectDocumentsPageWithDocumentListed(page)
    await expectAddFormEmpty(page)

    await openDeleteDocument(page, reference)
    await backLink(page).click()
    await expectDocumentsPageWithDocumentListed(page)
    await expectAddFormEmpty(page)
  })

  test('Yes, delete removes the document for good, with no success banner, an empty add form and its file no longer served', async ({
    page
  }) => {
    test.slow()
    const row = await uploadedDocumentRow(page)
    const fileHref = await row
      .getByRole('link', {
        name: `${copy.viewFile} ${copy.viewFileHidden(1)}`
      })
      .getAttribute('href')

    await openDeleteDocument(page, reference)
    await confirmDeleteDocument(page)

    await expect(documentRowFor(page, reference)).toHaveCount(0)
    await expect(page.locator('.govuk-notification-banner')).toHaveCount(0)
    await expectAddFormEmpty(page)
    await page.reload()
    await expect(documentRowFor(page, reference)).toHaveCount(0)
    await expect(page.getByRole('table')).toHaveCount(0)
    const response = await page.request.get(
      new URL(fileHref, page.url()).toString()
    )
    expect(response.status()).toBe(HTTP_NOT_FOUND)
  })

  test('shows the documents page, with the remaining documents and no error, when the document was already deleted in another tab', async ({
    page
  }) => {
    test.slow()
    await uploadedDocumentRow(page)
    await openDeleteDocument(page, reference)
    const deleteUrl = page.url()
    const otherTab = await page.context().newPage()
    await otherTab.goto(deleteUrl)
    await deleteButton(otherTab).click()
    await expect(documentRowFor(otherTab, reference)).toHaveCount(0)

    await deleteButton(page).click()

    await expect(
      page.getByRole('heading', { name: copy.title, level: 1 })
    ).toBeVisible()
    await expect(page.locator('.govuk-error-summary')).toHaveCount(0)
    await expect(documentRowFor(page, reference)).toHaveCount(0)

    await page.goto(deleteUrl)
    await expect(
      page.getByRole('heading', { name: copy.title, level: 1 })
    ).toBeVisible()
  })

  const returnWays = [
    [deleteCopy.noLink, (page) => cancelLink(page).click()],
    ['Back', (page) => backLink(page).click()],
    [deleteCopy.confirmButton, (page) => deleteButton(page).click()]
  ]

  for (const [way, goBack] of returnWays) {
    test(`${way} returns to the documents page whose Back link goes to the overview, when it was opened from the overview`, async ({
      page
    }) => {
      test.slow()
      await uploadedDocumentRow(page)
      await openDocumentsFromOverview(page)
      await openDeleteDocument(page, reference)
      await goBack(page)
      await backLink(page).click()
      await expect(
        page.getByRole('heading', { name: overviewCopy.title })
      ).toBeVisible()
    })

    test(`${way} returns to the documents page whose Back link goes to the review, when it was opened from a review Change link`, async ({
      page
    }) => {
      test.slow()
      await uploadedDocumentRow(page)
      await page.goto(
        withTrail(journeyUrl(page, documentsPage.slug), [REVIEW_SLUG])
      )
      await openDeleteDocument(page, reference)
      await goBack(page)
      await backLink(page).click()
      await expect(
        page.getByRole('heading', { level: 1, name: reviewCopy.title })
      ).toBeVisible()
    })
  }

  test('works with JavaScript turned off', async ({ page, browser }) => {
    test.slow()
    await uploadedDocumentRow(page)
    const documentsUrl = journeyUrl(page, documentsPage.slug)
    const noScript = await browser.newContext({
      javaScriptEnabled: false,
      storageState: await page.context().storageState()
    })
    const plainPage = await noScript.newPage()

    await plainPage.goto(documentsUrl)
    await removeLinkFor(plainPage, reference).click()
    await expect(
      plainPage.getByRole('heading', { name: deleteCopy.title, level: 1 })
    ).toBeVisible()
    await plainPage
      .getByRole('button', { name: deleteCopy.confirmButton })
      .click()
    await expect(
      plainPage.getByRole('heading', { name: copy.title, level: 1 })
    ).toBeVisible()
    await expect(documentRowFor(plainPage, reference)).toHaveCount(0)
    await noScript.close()
  })
})
