import { expect, test } from '@playwright/test'
import {
  expectNoSeriousOrCriticalViolations,
  openDocuments,
  signIn
} from '../../../../../fit/journey.js'
import { copy } from '../copy/copy.en.js'
import { allowedFileTypesHint, MAX_FILE_SIZE_LABEL } from '../upload-config.js'

const guidance = copy.guidance
const additional = guidance.additional

const openExpander = async (page) => {
  await page.getByText(additional.summary).click()
  await expect(
    page.getByRole('table', { name: additional.caption })
  ).toBeVisible()
}

test.describe('document upload guidance', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openDocuments(page)
  })

  test('tells the trader what to attach, above the form', async ({ page }) => {
    const intro =
      'You must attach a health certificate if this consignment requires one. If you do not have it now, you can add it later. All documents should be uploaded before the consignment arrives at the UK port. Documents must be in English and you must upload all pages.'
    await expect(page.getByText(intro)).toBeVisible()
    await expect(page.getByText(guidance.otherDocumentsLead)).toBeVisible()
    for (const document of guidance.otherDocuments) {
      await expect(page.getByText(document, { exact: true })).toBeVisible()
    }
    // The guidance introduces the form, so it must sit outside it.
    await expect(page.locator('form').getByText(intro)).toHaveCount(0)
    // ...and before it: the trader reads what to attach without scrolling past
    // the upload panel.
    await expect(
      page
        .locator('p.govuk-body', { hasText: intro })
        .locator('xpath=following::form[@data-max-file-size]')
    ).toHaveCount(1)
  })

  test('keeps the additional-documents table behind a closed expander', async ({
    page
  }) => {
    // A closed <details> maps to a group with no accessible name, so match on
    // the summary text it discloses.
    await expect(
      page.getByRole('group').filter({ hasText: additional.summary })
    ).toBeVisible()
    await expect(
      page.getByRole('table', { name: additional.caption })
    ).toBeHidden()

    await openExpander(page)

    const table = page.getByRole('table', { name: additional.caption })
    await expect(
      table.getByRole('columnheader', { name: additional.consignment })
    ).toBeVisible()
    await expect(
      table.getByRole('columnheader', { name: additional.documentsNeeded })
    ).toBeVisible()
    for (const row of additional.rows) {
      await expect(
        table.getByRole('row').filter({ hasText: row.consignment })
      ).toContainText(row.documents)
    }
  })

  test('states the file size and the allowed file types as the first two bullets of the file hint', async ({
    page
  }) => {
    const hintBullets = page.locator('#file-hint li')
    await expect(hintBullets.nth(0)).toHaveText(
      copy.file.smallerThan(MAX_FILE_SIZE_LABEL)
    )
    await expect(hintBullets.nth(1)).toHaveText(
      copy.file.allowedTypes(allowedFileTypesHint(copy))
    )
  })

  test('links out to the GOV.UK guidance in a new tab', async ({ page }) => {
    await openExpander(page)
    const link = page.getByRole('link', { name: additional.linkText })
    await expect(link).toHaveAttribute('href', additional.linkHref)
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('rel', 'noreferrer noopener')
  })

  test('expanded guidance has no serious or critical axe violations', async ({
    page
  }) => {
    await openExpander(page)
    await expectNoSeriousOrCriticalViolations(
      page,
      'Expanded document guidance'
    )
  })
})
