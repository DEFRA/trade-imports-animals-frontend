import { expect, test } from '@playwright/test'
import {
  expectNoSeriousOrCriticalViolations,
  openDocuments,
  signIn
} from '../../../../../fit/journey.js'
import { copy } from '../copy/copy.en.js'

const DROPPED_FILENAME = 'dropped-itahc.pdf'
const CHOSEN_FILENAME = 'chosen-itahc.pdf'

const dropZone = (page) => page.locator('.govuk-file-upload-wrapper')

const dropZoneButton = (page) =>
  page.getByRole('button', { name: copy.file.label })

const chosenFileStatus = (page) =>
  page.locator('.govuk-file-upload-button__status')

const expectDropZoneListening = (page) =>
  expect(chosenFileStatus(page)).toHaveText(copy.file.noFileChosen)

const fileInput = (page) => page.locator('input[type="file"]')

const chooseFile = (page, filename) =>
  fileInput(page).setInputFiles({
    name: filename,
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4 drop zone test')
  })

const dropFile = async (page, filename) => {
  const dataTransfer = await page.evaluateHandle((name) => {
    const transfer = new DataTransfer()
    transfer.items.add(
      new File(['%PDF-1.4 dropped'], name, { type: 'application/pdf' })
    )
    return transfer
  }, filename)
  await dropZoneButton(page).dispatchEvent('drop', { dataTransfer })
}

test.describe('document upload drop zone', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openDocuments(page)
    await expectDropZoneListening(page)
  })

  test('offers a drop zone with the service’s own choose-file button and drop instruction', async ({
    page
  }) => {
    await expect(dropZone(page)).toBeVisible()
    const chooseFileButton = dropZoneButton(page)
    await expect(chooseFileButton).toBeVisible()
    await expect(chooseFileButton).toContainText(copy.file.chooseButton)
    await expect(chooseFileButton).toContainText(copy.file.dropInstruction)
  })

  test('says no file is chosen, in a live region, until one is', async ({
    page
  }) => {
    const status = chosenFileStatus(page)
    await expect(status).toHaveText(copy.file.noFileChosen)
    await expect(status).toHaveAttribute('aria-live', 'polite')

    await chooseFile(page, CHOSEN_FILENAME)

    await expect(status).toHaveText(CHOSEN_FILENAME)
  })

  test('takes a file dropped onto the zone and names it', async ({ page }) => {
    await dropFile(page, DROPPED_FILENAME)

    await expect(chosenFileStatus(page)).toHaveText(DROPPED_FILENAME)
    await expect
      .poll(() =>
        fileInput(page).evaluate((input) => input.files[0]?.name ?? null)
      )
      .toBe(DROPPED_FILENAME)
  })

  test('enhancement leaves a single file input named file behind the zone', async ({
    page
  }) => {
    await expect(fileInput(page)).toHaveCount(1)
    await expect(fileInput(page)).toHaveAttribute('name', 'file')
  })

  test('draws the failed attachment on the zone itself', async ({ page }) => {
    await page.getByRole('button', { name: copy.addAnother }).click()

    await expect(page.locator('#file-error')).toContainText(
      copy.errors.fileRequired
    )
    await expect(
      page.locator('.govuk-form-group--error .govuk-file-upload-wrapper')
    ).toHaveCount(1)
    await expect(dropZoneButton(page)).toHaveAccessibleDescription(
      new RegExp(copy.errors.fileRequired)
    )
  })

  test('the chosen-file drop zone has no serious or critical axe violations', async ({
    page
  }) => {
    await chooseFile(page, CHOSEN_FILENAME)
    await expect(chosenFileStatus(page)).toHaveText(CHOSEN_FILENAME)

    await expectNoSeriousOrCriticalViolations(page, 'Document upload drop zone')
  })
})
