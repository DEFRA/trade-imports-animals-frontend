import { copy as journeyEn } from '../journey-copy/copy/copy.en.js'
import { expect, test } from '@playwright/test'
import {
  expectActionSummary,
  expectNotificationListOpen,
  notificationUrl,
  openNotificationView,
  signIn,
  submitCompleteNotification
} from '../../../../../../../../../fit/germinal-products-journey.js'
import { copy as sharedCopy } from '../../../../../../shared/copy.en.js'
import { copy } from './copy/copy.en.js'

const openDeletePage = async (page, reference) => {
  await openNotificationView(page, reference)
  await page
    .getByRole('button', {
      name: journeyEn.notificationActions.delete.text,
      exact: true
    })
    .click()
}

test.describe('germinal delete-notification feature', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('the delete page lists the reference, the commodity, the total quantity and the origin', async ({
    page
  }) => {
    const reference = await submitCompleteNotification(page)

    await openDeletePage(page, reference)

    await expect(
      page.getByRole('heading', { level: 1, name: copy.title })
    ).toBeVisible()
    await expect(page).toHaveTitle(
      `${copy.title} - Import notification service - GOV.UK`
    )
    await expectActionSummary(page, copy, reference)
  })

  test('Yes, delete lands on the germinal list, which no longer lists the notification', async ({
    page
  }) => {
    const reference = await submitCompleteNotification(page)
    await openDeletePage(page, reference)

    await page.getByRole('button', { name: copy.confirmButton }).click()

    await expectNotificationListOpen(page)
    await expect(page.getByText(reference, { exact: true })).toHaveCount(0)
  })

  test('the delete path of a deleted notification opens the germinal list', async ({
    page
  }) => {
    const reference = await submitCompleteNotification(page)
    await openDeletePage(page, reference)
    await page.getByRole('button', { name: copy.confirmButton }).click()

    await page.goto(notificationUrl(reference, 'delete'))

    await expectNotificationListOpen(page)
  })

  test('No, cancel returns to the view with the notification still submitted', async ({
    page
  }) => {
    const reference = await submitCompleteNotification(page)
    await openDeletePage(page, reference)

    await page.getByRole('link', { name: copy.noLink, exact: true }).click()

    await expect(page).toHaveURL(
      new RegExp(`${notificationUrl(reference, 'notification-view')}$`)
    )
    await expect(
      page.getByText(sharedCopy.journeyStrip.submitted, { exact: true })
    ).toBeVisible()
  })
})
