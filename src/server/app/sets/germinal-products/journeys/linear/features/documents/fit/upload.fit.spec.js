import { expect, test } from '@playwright/test'
import {
  addDocument,
  answerArrivalDetailsBy,
  AIR,
  cancelAndReturnToHub,
  answerTransporter,
  expectArrivalDetailsOpen,
  expectCaptionAboveHeading,
  expectDocumentsOpen,
  expectTransportersOpen,
  openIdentification,
  passIdentification,
  saveAndContinue,
  signIn
} from '../../../../../../../../../../fit/germinal-products-journey.js'
import { documentNamed } from '../../../../../../../../../../fit/live-animals-journey.js'
import { MAX_FILE_SIZE_LABEL } from '../../../../../../../shared/documents-page/upload-config.js'
import { copy as captionCopy } from '../../../flow/section-captions/copy/copy.en.js'
import { copy } from '../copy/copy.en.js'

const HTTP_OK = 200

const document = documentNamed('ITAHC-001', 'certificate.pdf')

const openUploadDocuments = async (page) => {
  await openIdentification(page)
  await passIdentification(page)
  await expectArrivalDetailsOpen(page)
  await answerArrivalDetailsBy(page, AIR)
  await expectTransportersOpen(page)
  await answerTransporter(page)
  await expectDocumentsOpen(page)
}

const rowFor = (page, reference) =>
  page.getByRole('row').filter({ hasText: reference })

test.describe('germinal upload documents', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('heads the page with the Documents caption and holds the four fields in order inside the File upload card, with the three foot buttons', async ({
    page
  }) => {
    await openUploadDocuments(page)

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
      tops.push((await page.getByLabel(label).first().boundingBox()).y)
    }
    expect(tops).toEqual([...tops].sort((a, b) => a - b))
    await expect(
      page.getByRole('button', { name: copy.addAnother })
    ).toBeVisible()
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
    await openUploadDocuments(page)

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
    await openUploadDocuments(page)

    const description = page.getByLabel(copy.file.label).first()
    await expect(description).toHaveAccessibleDescription(
      new RegExp(
        `${copy.file.mustBe}.*${copy.file.smallerThan(MAX_FILE_SIZE_LABEL)}.*${copy.file.upToMaximum(15)}.*${copy.file.noZipFiles}`,
        's'
      )
    )
  })

  test('lists an added document as scanning, then checked, keeps it after a reload and lets the attached file be downloaded', async ({
    page
  }) => {
    test.slow()
    await openUploadDocuments(page)

    await addDocument(page, document)

    const row = rowFor(page, document.accompanyingDocumentReference)
    await expect(row).toContainText(copy.scanTags.complete)
    await page.reload()
    await expect(row).toContainText(copy.scanTags.complete)
    const href = await row
      .getByRole('link', {
        name: `${copy.viewFile} ${copy.viewFileHidden(1)}`
      })
      .getAttribute('href')
    const response = await page.request.get(
      new URL(href, page.url()).toString()
    )
    expect(response.status()).toBe(HTTP_OK)
    expect((await response.text()).startsWith('%PDF-')).toBe(true)
  })

  test('refuses Save and add another with nothing entered, listing the four errors in order and repeating each inline', async ({
    page
  }) => {
    await openUploadDocuments(page)

    await page.getByRole('button', { name: copy.addAnother }).click()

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

  test('moves on to the addresses page on Save and continue', async ({
    page
  }) => {
    await openUploadDocuments(page)

    await saveAndContinue(page).click()

    await expect(page).toHaveURL(/\/addresses$|\/addresses\?/)
  })
})
