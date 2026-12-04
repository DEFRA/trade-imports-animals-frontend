import { expect, test } from '@playwright/test'
import {
  openDocuments,
  signIn
} from '../../../../../../../../../../fit/germinal-products-journey.js'
import { copy } from '../copy/copy.en.js'

const guidance = copy.guidance
const additional = guidance.additional

const additionalDocumentsTable = (page) =>
  page.getByRole('table', { name: additional.caption })

test.describe('germinal upload documents guidance', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openDocuments(page)
  })

  test('tells the trader what to attach before the upload form', async ({
    page
  }) => {
    await expect(page.getByText(guidance.intro)).toBeVisible()
    await expect(page.getByText(guidance.otherDocumentsLead)).toBeVisible()
    for (const document of guidance.otherDocuments) {
      await expect(page.getByText(document, { exact: true })).toBeVisible()
    }
    await expect(page.locator('form').getByText(guidance.intro)).toHaveCount(0)
    await expect(
      page
        .locator('p.govuk-body', { hasText: guidance.intro })
        .locator('xpath=following::form[@data-max-file-size]')
    ).toHaveCount(1)
  })

  test('keeps the additional documents table behind the closed expander, listing the documents for each type of consignment once opened, with a GOV.UK link that opens in a new tab', async ({
    page
  }) => {
    await expect(
      page.getByRole('group').filter({ hasText: additional.summary })
    ).toBeVisible()
    await expect(additionalDocumentsTable(page)).toBeHidden()

    await page.getByText(additional.summary).click()

    const table = additionalDocumentsTable(page)
    await expect(table).toBeVisible()
    await expect(table.getByRole('columnheader')).toHaveText([
      additional.consignment,
      additional.documentsNeeded
    ])
    for (const row of additional.rows) {
      await expect(
        table.getByRole('row').filter({ hasText: row.consignment })
      ).toContainText(row.documents)
    }
    const link = page.getByRole('link', { name: additional.linkText })
    await expect(link).toHaveAttribute('href', additional.linkHref)
    await expect(link).toHaveAttribute('target', '_blank')
  })
})
