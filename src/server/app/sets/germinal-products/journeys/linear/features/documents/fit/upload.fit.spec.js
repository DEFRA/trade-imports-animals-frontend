import { expect, test } from '@playwright/test'
import {
  BASE,
  addDocument,
  backLink,
  cancelAndReturnToHub,
  changeAnswerInAnotherTab,
  documentRowFor,
  errorSummary,
  errorSummaryLinks,
  expectAddressesOpen,
  expectCaptionAboveHeading,
  expectDocumentsOpen,
  fillDocument,
  followErrorLinkToField,
  journeyIdFromPage,
  openDocuments,
  openDocumentsFromOverview,
  openReview,
  removeDocument,
  removeButtonIn,
  saveAndContinue,
  saveAndReturnToHub,
  setUploadFile,
  signIn,
  documentNamed
} from '../../../../../fit/journey.js'
import { REFERENCE_MAX_LENGTH } from '../../../../../../../services/document-uploads/claim-contract.js'
import {
  MAX_FILE_SIZE_BYTES,
  MAX_FILE_SIZE_LABEL,
  fileTypeMessage,
  oversizeMessage
} from '../upload-config.js'
import { copy as captionCopy } from '../../../flow/section-captions/copy/copy.en.js'
import { copy as hubCopy } from '../../hub/copy/copy.en.js'
import { copy as reviewCopy } from '../../check-answers/copy/copy.en.js'
import { copy as transportCopy } from '../../transport/copy/copy.en.js'
import { MAX_DOCUMENTS } from '../contracts/max-documents.js'
import { copy } from '../copy/copy.en.js'
import { copy as sharedCopy } from '../../../../../../../shared/copy.en.js'

const HTTP_OK = 200
const REAL_SHAPED_REFERENCE =
  'CHEDA.GB.2026.1234567 AWB 125-12345675/INV 2026/0001-AB.CD'
const OVERSIZE_FILENAME = 'oversize.pdf'
const CLIENT_SIZE_SUMMARY = 'li[data-client-error="file-size-summary"]'

const document = documentNamed('ITAHC-001', 'certificate.pdf')
const secondDocument = documentNamed('ITAHC-002', 'second.pdf')

const fileUploadCard = (page) =>
  page.getByRole('region', { name: copy.fileUploadHeading })

const addedDocumentsTable = (page) =>
  fileUploadCard(page).getByRole('table', { name: copy.table.caption })

const uploadControl = (page) =>
  page.getByRole('button', { name: copy.file.label })

const addAnotherButton = (page) =>
  page.getByRole('button', { name: copy.addAnother })

const viewFileLink = (row, documentNumber) =>
  row.getByRole('link', {
    name: `${copy.viewFile} ${copy.viewFileHidden(documentNumber)}`
  })

const fillDetails = async (page, entry = document) => {
  const issued = entry.accompanyingDocumentDateOfIssue
  await page
    .getByLabel(copy.reference.label)
    .fill(entry.accompanyingDocumentReference)
  await page
    .getByLabel(copy.documentType.label)
    .selectOption(entry.accompanyingDocumentType)
  await page
    .getByLabel(copy.dateOfIssue.label)
    .fill(`${issued.day}/${issued.month}/${issued.year}`)
}

const expectDetailsKept = async (page, entry = document) => {
  const issued = entry.accompanyingDocumentDateOfIssue
  await expect(page.getByLabel(copy.reference.label)).toHaveValue(
    entry.accompanyingDocumentReference
  )
  await expect(page.getByLabel(copy.documentType.label)).toHaveValue(
    entry.accompanyingDocumentType
  )
  await expect(page.getByLabel(copy.dateOfIssue.label)).toHaveValue(
    `${issued.day}/${issued.month}/${issued.year}`
  )
}

const expectNoDocumentsAdded = (page) =>
  expect(addedDocumentsTable(page)).toHaveCount(0)

const addDocumentsToCapacity = async (page) => {
  for (let number = 1; number <= MAX_DOCUMENTS; number++) {
    await addDocument(
      page,
      documentNamed(`ITAHC-CAPACITY-${number}`, `itahc-capacity-${number}.pdf`)
    )
  }
}

const refuseEmptyAdd = async (page) => {
  await addAnotherButton(page).click()
  await expect(errorSummary(page)).toBeVisible()
}

const openDocumentsFromReviewChangeLink = async (page) => {
  await openReview(page)
  await page
    .getByRole('link', {
      name: new RegExp(`^Change ${reviewCopy.hidden.document(1)}`)
    })
    .click()
  await expectDocumentsOpen(page)
}

test.describe('germinal upload documents', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('heads the page with the Documents caption and holds the four fields in order inside the File upload card, with the three foot buttons', async ({
    page
  }) => {
    await openDocuments(page)

    await expectCaptionAboveHeading(page, {
      captionText: captionCopy.sections.documents,
      headingName: copy.title
    })
    await expect(
      page.getByRole('heading', { name: copy.fileUploadHeading })
    ).toBeVisible()
    const fieldLabels = [
      copy.reference.label,
      copy.documentType.label,
      copy.dateOfIssue.label,
      copy.file.label
    ]
    const tops = []
    for (const label of fieldLabels) {
      tops.push((await fileUploadCard(page).getByLabel(label).boundingBox()).y)
    }
    expect(tops).toEqual([...tops].sort((a, b) => a - b))
    await expect(addAnotherButton(page)).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Save and continue' })
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Save and return to overview' })
    ).toBeVisible()
    await expect(cancelAndReturnToHub(page)).toBeVisible()
  })

  test('offers the thirteen document types after Select one, in order', async ({
    page
  }) => {
    await openDocuments(page)

    const options = await page
      .getByLabel(copy.documentType.label)
      .locator('option')
      .allTextContents()
    expect(options).toEqual([
      copy.documentType.selectText,
      ...Object.values(copy.types)
    ])
  })

  test('states the attachment rules in the file hint', async ({ page }) => {
    await openDocuments(page)

    const fileField = page.getByLabel(copy.file.label).first()
    await expect(fileField).toHaveAccessibleDescription(
      new RegExp(
        `${copy.file.mustBe}.*${copy.file.smallerThan(MAX_FILE_SIZE_LABEL)}.*${copy.file.upToMaximum(15)}.*${copy.file.noZipFiles}`,
        's'
      )
    )
  })

  test('gives the document reference no hint and the date of issue the example hint', async ({
    page
  }) => {
    await openDocuments(page)

    await expect(
      page.getByLabel(copy.reference.label)
    ).toHaveAccessibleDescription('')
    await expect(
      page.getByLabel(copy.dateOfIssue.label)
    ).toHaveAccessibleDescription(copy.dateOfIssue.hint)
  })

  test('lists an added document as scanning, then checked, keeps it after a reload and lets the attached file be downloaded', async ({
    page
  }) => {
    test.slow()
    await openDocuments(page)

    await addDocument(page, document)

    const row = documentRowFor(page, document.accompanyingDocumentReference)
    await expect(row).toContainText(copy.scanTags.scanning)
    await expect(row).toContainText(copy.scanTags.complete)
    await page.reload()
    await expect(row).toContainText(copy.scanTags.complete)
    const href = await viewFileLink(row, 1).getAttribute('href')
    const response = await page.request.get(
      new URL(href, page.url()).toString()
    )
    expect(response.status()).toBe(HTTP_OK)
    expect((await response.text()).startsWith('%PDF-')).toBe(true)
  })

  test('refuses Save and add another with nothing entered, listing the four errors in order and repeating each inline', async ({
    page
  }) => {
    await openDocuments(page)

    await addAnotherButton(page).click()

    const summary = page.getByRole('alert')
    await expect(summary).toContainText('There is a problem')
    const expected = [
      copy.errors.referenceRequired,
      copy.errors.typeRequired,
      copy.errors.dateRequired,
      copy.errors.fileRequired
    ]
    await expect(summary.getByRole('link')).toHaveText(expected)
    for (const message of expected) {
      await expect(page.getByText(message)).toHaveCount(2)
    }
  })

  test('moves on to Consignment addresses on Save and continue with an untouched form', async ({
    page
  }) => {
    await openDocuments(page)

    await saveAndContinue(page).click()

    await expect(page).toHaveURL(/\/addresses$|\/addresses\?/)
    await expectAddressesOpen(page)
  })

  test('opens at its own address under this notification in the germinal products set', async ({
    page
  }) => {
    await openDocuments(page)
    const documentsPath = `${BASE}/notifications/${journeyIdFromPage(page)}/accompanying-documents`

    await page.goto(documentsPath)

    expect(new URL(page.url()).pathname).toBe(documentsPath)
    await expect(
      page.getByRole('heading', { level: 1, name: copy.title })
    ).toBeVisible()
  })

  test('answers a GET of the page with cache-control no-store', async ({
    page
  }) => {
    await openDocuments(page)

    const response = await page.request.get(page.url())

    expect(response.status()).toBe(HTTP_OK)
    expect(response.headers()['cache-control']).toBe('no-store')
  })
})

test.describe('germinal upload documents reference and date checks', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openDocuments(page)
  })

  test('lists a 58-character reference of letters, numbers, spaces, hyphens, full stops and forward slashes exactly as typed', async ({
    page
  }) => {
    test.slow()
    await addDocument(page, documentNamed(REAL_SHAPED_REFERENCE, 'cert.pdf'))

    await expect(
      addedDocumentsTable(page).getByRole('cell', {
        name: REAL_SHAPED_REFERENCE,
        exact: true
      })
    ).toBeVisible()
  })

  test('refuses a reference over 58 characters with the length error, linked to the reference field, which keeps what was typed, and adds no document', async ({
    page
  }) => {
    const reference = 'R'.repeat(REFERENCE_MAX_LENGTH + 1)
    await addDocument(page, documentNamed(reference, 'cert.pdf'))

    await followErrorLinkToField(
      page,
      copy.errors.referenceMaxLength(REFERENCE_MAX_LENGTH),
      page.getByLabel(copy.reference.label)
    )
    await expect(page.getByLabel(copy.reference.label)).toHaveValue(reference)
    await expectNoDocumentsAdded(page)
  })

  test('refuses a reference carrying a disallowed character with the characters error, linked to the reference field, which keeps what was typed, and adds no document', async ({
    page
  }) => {
    const reference = 'ITAHC#2026'
    await addDocument(page, documentNamed(reference, 'cert.pdf'))

    await followErrorLinkToField(
      page,
      copy.errors.referenceCharacters,
      page.getByLabel(copy.reference.label)
    )
    await expect(page.getByLabel(copy.reference.label)).toHaveValue(reference)
    await expectNoDocumentsAdded(page)
  })

  test('refuses a date of issue that is not a real date with Enter a real date, linked to the date field, which keeps what was typed, and keeps the reference', async ({
    page
  }) => {
    await fillDetails(page)
    await page.getByLabel(copy.dateOfIssue.label).fill('31/2/2026')
    await setUploadFile(page, document.filename)
    await addAnotherButton(page).click()

    await followErrorLinkToField(
      page,
      copy.errors.dateInvalid,
      page.getByLabel(copy.dateOfIssue.label)
    )
    await expect(page.getByLabel(copy.dateOfIssue.label)).toHaveValue(
      '31/2/2026'
    )
    await expect(page.getByLabel(copy.reference.label)).toHaveValue(
      document.accompanyingDocumentReference
    )
  })
})

test.describe('germinal upload documents file checks', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openDocuments(page)
  })

  test('refuses a file of 50MB or more in the browser with the size error, linked to the file field, keeping the details and adding no document', async ({
    page
  }) => {
    test.slow()
    await fillDetails(page)
    await setUploadFile(
      page,
      OVERSIZE_FILENAME,
      Buffer.alloc(MAX_FILE_SIZE_BYTES + 100_000, 1)
    )
    await addAnotherButton(page).click()

    const link = page
      .locator(CLIENT_SIZE_SUMMARY)
      .getByRole('link', { name: oversizeMessage(copy) })
    await expect(link).toBeVisible()
    await link.click()
    await expect(uploadControl(page)).toBeFocused()
    await expectDetailsKept(page)
    await expectNoDocumentsAdded(page)
  })

  test('refuses a file the upload service finds too large with the size error, linked to the file field, keeping the details and adding no document', async ({
    page
  }) => {
    test.slow()
    await fillDetails(page)
    await setUploadFile(page, OVERSIZE_FILENAME)
    await addAnotherButton(page).click()

    await followErrorLinkToField(
      page,
      oversizeMessage(copy),
      uploadControl(page)
    )
    await expectDetailsKept(page)
    await expectNoDocumentsAdded(page)
  })

  test('refuses a ZIP file with the file type error, linked to the file field, keeping the details and adding no document', async ({
    page
  }) => {
    await fillDetails(page)
    await setUploadFile(
      page,
      'notes.zip',
      Buffer.from('zip bytes'),
      'application/zip'
    )
    await addAnotherButton(page).click()

    await followErrorLinkToField(
      page,
      fileTypeMessage(copy),
      uploadControl(page)
    )
    await expectDetailsKept(page)
    await expectNoDocumentsAdded(page)
  })

  test('refuses a file holding no bytes with The selected file is empty, linked to the file field, keeping the details and adding no document', async ({
    page
  }) => {
    test.slow()
    await fillDetails(page)
    await setUploadFile(page, 'itahc-empty.pdf', Buffer.alloc(0))
    await addAnotherButton(page).click()

    await followErrorLinkToField(
      page,
      copy.errors.fileEmpty,
      uploadControl(page)
    )
    await expectDetailsKept(page)
    await expectNoDocumentsAdded(page)
  })
})

test.describe('germinal upload documents capacity', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openDocuments(page)
  })

  test('takes a fifteenth document, then closes the add control with the limit beside it and refuses a further document with the limit in the summary linked to the list, on no field, keeping the fifteen', async ({
    page
  }) => {
    test.slow()
    await addDocumentsToCapacity(page)

    const message = copy.errors.maxDocuments(MAX_DOCUMENTS)
    await expect(
      documentRowFor(page, `ITAHC-CAPACITY-${MAX_DOCUMENTS}`)
    ).toBeVisible()
    await expect(addAnotherButton(page)).toHaveAttribute(
      'aria-disabled',
      'true'
    )
    await expect(addAnotherButton(page)).toHaveAccessibleDescription(
      new RegExp(message)
    )

    await fillDetails(page)
    await saveAndContinue(page).click()

    const summaryLinks = errorSummaryLinks(page)
    await expect(summaryLinks).toHaveText([message])
    await expect(summaryLinks).toHaveAttribute('href', '#documents-added')
    for (const [label, hint] of [
      [copy.reference.label, ''],
      [copy.documentType.label, ''],
      [copy.dateOfIssue.label, copy.dateOfIssue.hint]
    ]) {
      await expect(page.getByLabel(label)).toHaveAccessibleDescription(hint)
    }
    await expect(addedDocumentsTable(page).getByRole('row')).toHaveCount(
      MAX_DOCUMENTS + 1
    )
  })
})

test.describe('germinal upload documents added-documents table', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openDocuments(page)
  })

  test('heads the table Document reference, Document type, Date of issue, Status and a hidden Action, and ends the row with the chosen type, View file and Remove', async ({
    page
  }) => {
    test.slow()
    await addDocument(page, {
      ...document,
      accompanyingDocumentType: 'COMMERCIAL_INVOICE'
    })
    const row = documentRowFor(page, document.accompanyingDocumentReference)
    await expect(row).toContainText(copy.scanTags.complete)

    await expect(
      addedDocumentsTable(page).getByRole('columnheader')
    ).toHaveText([
      copy.table.reference,
      copy.table.type,
      copy.table.dateOfIssue,
      copy.table.status,
      copy.table.actionsHidden
    ])
    await expect(
      addedDocumentsTable(page).getByRole('columnheader').last()
    ).toHaveClass(/govuk-!-text-align-right/)
    await expect(
      addedDocumentsTable(page)
        .getByRole('columnheader')
        .last()
        .locator('.govuk-visually-hidden')
    ).toHaveText(copy.table.actionsHidden)
    await expect(row).toContainText(copy.types.COMMERCIAL_INVOICE)
    const actionsCell = row.getByRole('cell').last()
    await expect(viewFileLink(actionsCell, 1)).toBeVisible()
    await expect(removeButtonIn(actionsCell, 1)).toBeVisible()
  })

  test('a Remove selected on a page left open after the notification changed elsewhere says the notification has been updated and keeps the document and its file', async ({
    page
  }) => {
    test.slow()
    await addDocument(page, document)
    const staleTab = page
    const row = documentRowFor(staleTab, document.accompanyingDocumentReference)
    await expect(row).toContainText(copy.scanTags.complete)
    await changeAnswerInAnotherTab(staleTab, journeyIdFromPage(staleTab))

    await removeButtonIn(staleTab, 1).click()

    await expect(
      staleTab.getByText(sharedCopy.staleActionRejected.title)
    ).toBeVisible()
    await expect(row).toBeVisible()
    const href = await viewFileLink(row, 1).getAttribute('href')
    const file = await staleTab.request.get(
      new URL(href, staleTab.url()).toString()
    )
    expect(file.status()).toBe(HTTP_OK)
  })

  test('removes the only document, leaving it unlisted and the File upload card with no table, also after a reload', async ({
    page
  }) => {
    test.slow()
    await addDocument(page, document)
    const row = documentRowFor(page, document.accompanyingDocumentReference)
    await expect(row).toBeVisible()

    await removeDocument(page, 1)

    await expect(row).toHaveCount(0)
    await expectNoDocumentsAdded(page)
    await page.reload()
    await expectNoDocumentsAdded(page)
  })
})

test.describe('germinal upload documents added-documents table without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openDocuments(page)
  })

  test('takes a document off the list when Remove is selected, leaving no table', async ({
    page
  }) => {
    await addDocument(page, documentNamed('REMOVE-0001', 'itahc-remove.pdf'))

    await removeDocument(page, 1)

    await expect(page.getByRole('table')).toHaveCount(0)
  })
})

test.describe('germinal upload documents save buttons', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openDocuments(page)
  })

  test('adds a complete document once on Save and continue and shows Consignment addresses, then adds another on Save and return to overview and lists both on reopening', async ({
    page
  }) => {
    test.slow()
    await fillDocument(page, document)
    await saveAndContinue(page).click()
    await expectAddressesOpen(page)

    await openDocumentsFromOverview(page)
    await expect(
      documentRowFor(page, document.accompanyingDocumentReference)
    ).toHaveCount(1)
    await fillDocument(page, secondDocument)
    await saveAndReturnToHub(page).click()
    await expect(
      page.getByRole('heading', { level: 1, name: hubCopy.title })
    ).toBeVisible()

    await page.getByRole('link', { name: hubCopy.rows.documents.title }).click()
    await expect(addedDocumentsTable(page).getByRole('row')).toHaveCount(3)
    await expect(
      documentRowFor(page, document.accompanyingDocumentReference)
    ).toBeVisible()
    await expect(
      documentRowFor(page, secondDocument.accompanyingDocumentReference)
    ).toBeVisible()
  })

  test('refuses Save and return to overview with a reference and no type, listing the type, date and file errors in the summary and inline, keeping the reference and saving nothing', async ({
    page
  }) => {
    await page
      .getByLabel(copy.reference.label)
      .fill(document.accompanyingDocumentReference)

    await saveAndReturnToHub(page).click()

    const expected = [
      copy.errors.typeRequired,
      copy.errors.dateRequired,
      copy.errors.fileRequired
    ]
    await expect(errorSummaryLinks(page)).toHaveText(expected)
    for (const message of expected) {
      await expect(
        page.locator('.govuk-error-message', { hasText: message })
      ).toHaveCount(1)
    }
    await expectDocumentsOpen(page)
    await expect(page.getByLabel(copy.reference.label)).toHaveValue(
      document.accompanyingDocumentReference
    )
    await openDocumentsFromOverview(page)
    await expectNoDocumentsAdded(page)
  })
})

test.describe('germinal upload documents back link', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('goes back to Transporter details when the trader saved and continued from there, also after a refusal', async ({
    page
  }) => {
    await openDocuments(page)
    await refuseEmptyAdd(page)

    await backLink(page).click()

    await expect(
      page.getByRole('heading', {
        level: 1,
        name: transportCopy.transporters.title
      })
    ).toBeVisible()
  })

  test('goes back to the overview when the page was opened from its task, also after a refusal', async ({
    page
  }) => {
    await openDocuments(page)
    await openDocumentsFromOverview(page)
    await refuseEmptyAdd(page)

    await backLink(page).click()

    await expect(
      page.getByRole('heading', { level: 1, name: hubCopy.title })
    ).toBeVisible()
  })

  test('goes back to Review your notification when the page was opened from its Change link, also after a refusal', async ({
    page
  }) => {
    test.slow()
    await openDocumentsFromReviewChangeLink(page)
    await refuseEmptyAdd(page)

    await backLink(page).click()

    await expect(
      page.getByRole('heading', { level: 1, name: reviewCopy.title })
    ).toBeVisible()
  })

  test('still goes back to Review your notification after a document is removed', async ({
    page
  }) => {
    test.slow()
    await openDocumentsFromReviewChangeLink(page)
    await addDocument(page, document)
    await addDocument(page, secondDocument)
    const rows = addedDocumentsTable(page).getByRole('row')
    await expect(
      documentRowFor(page, secondDocument.accompanyingDocumentReference)
    ).toBeVisible()
    const countBefore = await rows.count()

    await removeDocument(page, 1)

    await expect(rows).toHaveCount(countBefore - 1)
    await backLink(page).click()
    await expect(
      page.getByRole('heading', { level: 1, name: reviewCopy.title })
    ).toBeVisible()
  })
})

for (const { javaScriptEnabled, describeName } of [
  {
    javaScriptEnabled: true,
    describeName: 'germinal upload documents across the browser history'
  },
  {
    javaScriptEnabled: false,
    describeName:
      'germinal upload documents across the browser history without JavaScript'
  }
]) {
  test.describe(describeName, () => {
    test.use({ javaScriptEnabled })

    test.beforeEach(async ({ page }) => {
      await signIn(page)
      await openDocuments(page)
    })

    test('adds a second document after leaving the page and coming back with the browser back button, listing both', async ({
      page
    }) => {
      test.slow()
      await addDocument(page, document)
      await expect(
        documentRowFor(page, document.accompanyingDocumentReference)
      ).toBeVisible()
      await saveAndContinue(page).click()
      await expectAddressesOpen(page)

      await page.goBack()
      await addDocument(page, secondDocument)

      await expectDocumentsOpen(page)
      await expect(
        documentRowFor(page, document.accompanyingDocumentReference)
      ).toBeVisible()
      await expect(
        documentRowFor(page, secondDocument.accompanyingDocumentReference)
      ).toBeVisible()
    })
  })
}
