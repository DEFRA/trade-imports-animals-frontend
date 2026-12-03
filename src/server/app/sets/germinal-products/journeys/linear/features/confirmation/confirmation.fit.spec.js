import { expect, test } from '@playwright/test'
import {
  BASE,
  declareAndSubmit,
  expectNoSeriousOrCriticalViolations,
  signIn
} from '../../../../../../../../../fit/germinal-products-journey.js'
import { copy } from './copy/copy.en.js'

test.describe('germinal confirmation', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await declareAndSubmit(page)
  })

  test('shows the two transport paragraphs and the ITAHC reminder', async ({
    page
  }) => {
    await expect(
      page.getByRole('heading', { name: copy.transporting.heading })
    ).toBeVisible()
    for (const paragraph of copy.transporting.paragraphs) {
      await expect(page.getByText(paragraph)).toBeVisible()
    }
    await expect(
      page.getByRole('heading', { name: copy.outstanding.heading })
    ).toBeVisible()
    await expect(
      page.getByText(copy.outstanding.documents, { exact: true })
    ).toBeVisible()
  })

  test('titles the page Import notification submitted', async ({ page }) => {
    await expect(page).toHaveTitle(
      `${copy.title} - Import notification service - GOV.UK`
    )
  })

  test('returns to the germinal list from the dashboard link', async ({
    page
  }) => {
    await page
      .getByRole('link', { name: copy.viewOrAmend.dashboardLink })
      .click()

    await expect(page).toHaveURL(new RegExp(`${BASE}/?$`))
  })

  test('has no serious or critical axe violations', async ({ page }) => {
    await expectNoSeriousOrCriticalViolations(page, 'Germinal confirmation')
  })
})
