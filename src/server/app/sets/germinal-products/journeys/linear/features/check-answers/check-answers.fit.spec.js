import { expect, test } from '@playwright/test'
import {
  DONOR_NAME_OR_ID,
  expectNoSeriousOrCriticalViolations,
  notificationUrl,
  openDeclaration,
  openNotificationView,
  openReview,
  SEEDED_QUANTITY,
  signIn,
  submitCompleteNotification,
  withoutJavaScript
} from '../../../../../../../../../fit/germinal-products-journey.js'
import { formSubmittedBy } from '../../../../../../../../../fit/notification-actions.js'
import { copy as sharedCopy } from '../../../../../../shared/copy.en.js'
import { CHED_TYPE_CODE } from '../../../../../../shared/review-page/view-header.js'
import { copy as commoditiesCopy } from '../commodities/copy/copy.en.js'
import { copy as declarationCopy } from '../../../../../../shared/declaration-page/copy/copy.en.js'
import { copy } from './copy/copy.en.js'

test.describe('germinal review', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('shows nothing unfinished for a complete notification and Continue opens the declaration', async ({
    page
  }) => {
    await openDeclaration(page)

    await expect(
      page.getByRole('heading', { level: 1, name: declarationCopy.title })
    ).toBeVisible()
  })

  test('titles the review and the declaration with their own names', async ({
    page
  }) => {
    await openReview(page)
    await expect(page).toHaveTitle(
      `${copy.title} - Import notification service - GOV.UK`
    )

    await page.getByRole('button', { name: copy.submit.button }).click()

    await expect(page).toHaveTitle(
      `${declarationCopy.title} - Import notification service - GOV.UK`
    )
  })

  test('reads the species block back with its quantity and identifier', async ({
    page
  }) => {
    await openReview(page)

    await expect(page.getByRole('alert')).toHaveCount(0)
    await expect(page.getByText(DONOR_NAME_OR_ID)).toBeVisible()
    await expect(
      page
        .locator('.govuk-summary-list__row')
        .filter({
          hasText: commoditiesCopy.consignmentDetails.quantity.label
        })
        .locator('.govuk-summary-list__value')
    ).toHaveText(SEEDED_QUANTITY)
  })

  test('opens Commodity details from the Temperature Change link', async ({
    page
  }) => {
    await openReview(page)

    await page
      .getByRole('link', {
        name: new RegExp(`^Change ${copy.hidden.temperature}`)
      })
      .click()

    await expect(
      page.getByRole('heading', {
        level: 1,
        name: commoditiesCopy.consignmentDetails.title
      })
    ).toBeVisible()
  })

  test('has no serious or critical axe violations', async ({ page }) => {
    await openReview(page)

    await expectNoSeriousOrCriticalViolations(page, 'Germinal review')
  })
})

test.describe('germinal view of a submitted notification', () => {
  let reference

  test.beforeEach(async ({ page }) => {
    await signIn(page)
    reference = await submitCompleteNotification(page)
    await openNotificationView(page, reference)
  })

  test('ends with the import reference numbers', async ({ page }) => {
    const references = page.getByRole('region', {
      name: copy.importReferences.heading
    })

    await expect(references).toContainText(reference)
    await expect(references).toContainText(CHED_TYPE_CODE)
  })

  test('holds the Amend link, the Copy as new button and the Delete link when JavaScript is off', async ({
    page,
    browser
  }) => {
    await withoutJavaScript(page, browser, async (plainPage) => {
      await expect(
        plainPage.getByRole('button', {
          name: copy.viewHeader.amend,
          exact: true
        })
      ).toHaveAttribute('href', notificationUrl(reference, 'amend'))
      const { submitButtons } = await formSubmittedBy(
        plainPage.getByRole('button', {
          name: sharedCopy.notificationActions.copy.text,
          exact: true
        })
      )
      await expect(submitButtons).toHaveCount(1)
      await expect(
        plainPage.getByRole('button', {
          name: sharedCopy.notificationActions.delete.text,
          exact: true
        })
      ).toHaveAttribute('href', notificationUrl(reference, 'delete'))
    })
  })
})
