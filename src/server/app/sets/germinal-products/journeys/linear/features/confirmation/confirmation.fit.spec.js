import { expect, test } from '@playwright/test'
import {
  BASE,
  declareAndSubmit,
  expectNoSeriousOrCriticalViolations,
  signIn
} from '../../../../../../../../../fit/germinal-products-journey.js'
import { documentNamed } from '../../../../../../../../../fit/document-entries.js'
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
      page.getByText(copy.outstanding.intro, { exact: true })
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

test.describe('germinal confirmation with an uploaded document', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('still reminds the trader to upload the ITAHC when only another veterinary certificate was uploaded', async ({
    page
  }) => {
    test.slow()
    await declareAndSubmit(page, {
      documents: [
        {
          ...documentNamed('VET-001', 'veterinary-certificate.pdf'),
          accompanyingDocumentType: 'VETERINARY_HEALTH_CERTIFICATE'
        }
      ]
    })

    await expect(
      page.getByText(copy.outstanding.documents, { exact: true })
    ).toBeVisible()
  })

  test('opens straight on Transporting the consignment once an ITAHC was uploaded and every species identified', async ({
    page
  }) => {
    test.slow()
    await declareAndSubmit(page, {
      documents: [documentNamed('ITAHC-001', 'certificate.pdf')]
    })

    await expect(page.getByRole('heading', { level: 2 }).first()).toHaveText(
      copy.transporting.heading
    )
    await expect(
      page.getByText(copy.outstanding.documents, { exact: true })
    ).toHaveCount(0)
  })
})
