import { expect, test } from '@playwright/test'
import {
  AMENDED_ORIGIN,
  changeOriginOnAmendment,
  expectNotificationListOpen,
  france,
  notificationUrl,
  signIn,
  startAmendment,
  startNotificationFromList,
  journeyIdFromPage,
  submitCompleteNotification,
  summaryRowOf
} from '../../../../../../../../../fit/germinal-products-journey.js'
import { cancelAmendLink } from '../../../../../../../../../fit/notification-actions.js'
import { copy as sharedCopy } from '../../../../../../shared/copy.en.js'
import { copy as reviewCopy } from '../check-answers/copy/copy.en.js'
import { copy } from './copy/copy.en.js'

test.describe('germinal cancel-amend feature', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('the overview strip reads Amend with a Cancel amend link that opens the cancel-amendment page', async ({
    page
  }) => {
    const reference = await submitCompleteNotification(page)
    await startAmendment(page, reference)
    await page.goto(notificationUrl(reference, ''))

    await expect(page.locator('.app-journey-strip')).toContainText(
      sharedCopy.journeyStrip.amend
    )
    await cancelAmendLink(page).click()

    await expect(
      page.getByRole('heading', { level: 1, name: copy.title })
    ).toBeVisible()
    await expect(page).toHaveTitle(
      `${copy.title} - Import notification service - GOV.UK`
    )
    await expect(page).toHaveURL(
      new RegExp(`/germinal-products/notifications/${reference}/cancel-amend$`)
    )
  })

  test('confirming returns to the view, submitted, with the submitted answers and not the amended ones', async ({
    page
  }) => {
    const reference = await submitCompleteNotification(page)
    await startAmendment(page, reference)
    await changeOriginOnAmendment(page, AMENDED_ORIGIN)
    await page.goto(notificationUrl(reference, ''))
    await cancelAmendLink(page).click()

    await page.getByRole('button', { name: copy.confirmButton }).click()

    await expect(page).toHaveURL(
      new RegExp(`/notifications/${reference}/notification-view`)
    )
    await expect(
      page.getByText(sharedCopy.journeyStrip.submitted, { exact: true })
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { level: 1, name: reference, exact: true })
    ).toBeVisible()
    await expect(
      summaryRowOf(page, reviewCopy.rows.countryOfOrigin)
    ).toContainText(france.name)
    await expect(
      summaryRowOf(page, reviewCopy.rows.countryOfOrigin)
    ).not.toContainText(AMENDED_ORIGIN)
  })

  test('the cancel-amendment path of a notification nobody is amending opens the germinal list', async ({
    page
  }) => {
    await startNotificationFromList(page)
    const reference = journeyIdFromPage(page)

    await page.goto(notificationUrl(reference, 'cancel-amend'))

    await expectNotificationListOpen(page)
  })
})
