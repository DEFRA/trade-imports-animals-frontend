import { copy as journeyEn } from '../journey-copy/copy/copy.en.js'
import { expect, test } from '@playwright/test'
import {
  BASE,
  expectActionSummary,
  expectNotificationListOpen,
  journeyIdFromPage,
  notificationUrl,
  openNotificationView,
  signIn,
  startNotificationFromList,
  submitCompleteNotification,
  withoutJavaScript
} from '../../../../../../../../../fit/germinal-products-journey.js'
import { copy as sharedCopy } from '../../../../../../shared/copy.en.js'
import { copy as reviewCopy } from '../check-answers/copy/copy.en.js'
import { copy } from './copy/copy.en.js'

const amendLink = (page) =>
  page.getByRole('button', { name: reviewCopy.viewHeader.amend, exact: true })

const statusStrip = (page) => page.locator('.app-journey-strip')

test.describe('germinal amend feature', () => {
  let reference

  test.beforeEach(async ({ page }) => {
    await signIn(page)
    reference = await submitCompleteNotification(page)
    await openNotificationView(page, reference)
  })

  test('the submitted view is titled with its reference and offers Amend as a link that leaves the notification submitted', async ({
    page
  }) => {
    await expect(page).toHaveTitle(
      `${reference} - Import notification service - GOV.UK`
    )
    await expect(amendLink(page)).toHaveAttribute(
      'href',
      notificationUrl(reference, 'amend')
    )

    await amendLink(page).click()
    await page.goBack()

    await expect(
      page.getByText(sharedCopy.journeyStrip.submitted, { exact: true })
    ).toBeVisible()
  })

  test('the confirmation page asks the question, with no status strip, over the four summary rows', async ({
    page
  }) => {
    await amendLink(page).click()

    await expect(page).toHaveTitle(
      `${copy.title} - Import notification service - GOV.UK`
    )
    await expect(
      page.getByRole('heading', { level: 1, name: copy.title })
    ).toBeVisible()
    await expect(statusStrip(page)).toHaveCount(0)
    await expectActionSummary(page, copy, reference)
    await expect(page.getByText(copy.question)).toBeVisible()
    await expect(
      page.getByRole('button', { name: copy.confirmButton })
    ).toBeVisible()
    await expect(
      page.getByRole('link', { name: copy.goBackLink, exact: true })
    ).toBeVisible()
  })

  test('Yes, amend opens the review with the status strip reading Amend, ending with Continue, Cancel amend and Delete', async ({
    page
  }) => {
    await amendLink(page).click()
    await page.getByRole('button', { name: copy.confirmButton }).click()

    await expect(page).toHaveURL(
      new RegExp(`/notifications/${reference}/notification-view`)
    )
    await expect(statusStrip(page)).toContainText(sharedCopy.journeyStrip.amend)
    await expect(
      page.getByRole('heading', { level: 1, name: reviewCopy.title })
    ).toBeVisible()
    await expect(
      page.locator('main .govuk-button-group').last().locator('> *')
    ).toHaveText([
      reviewCopy.submit.button,
      sharedCopy.journeyStrip.cancelAmend,
      journeyEn.notificationActions.delete.text
    ])
  })

  test('titles the review of an amendment Review your notification', async ({
    page
  }) => {
    await amendLink(page).click()
    await page.getByRole('button', { name: copy.confirmButton }).click()

    await expect(page).toHaveTitle(
      `${reviewCopy.title} - Import notification service - GOV.UK`
    )
  })

  test('No, cancel and Back return to the view with the notification still submitted', async ({
    page
  }) => {
    await amendLink(page).click()
    await page.getByRole('link', { name: copy.goBackLink, exact: true }).click()
    await expect(
      page.getByText(sharedCopy.journeyStrip.submitted, { exact: true })
    ).toBeVisible()

    await amendLink(page).click()
    await page.getByRole('link', { name: 'Back', exact: true }).click()
    await expect(
      page.getByText(sharedCopy.journeyStrip.submitted, { exact: true })
    ).toBeVisible()
  })

  test('with JavaScript off, Amend still opens the confirmation page and Yes, amend still starts the amendment', async ({
    page,
    browser
  }) => {
    await withoutJavaScript(page, browser, async (plainPage) => {
      await amendLink(plainPage).click()
      await expect(
        plainPage.getByRole('heading', { level: 1, name: copy.title })
      ).toBeVisible()

      await plainPage.getByRole('button', { name: copy.confirmButton }).click()

      await expect(statusStrip(plainPage)).toContainText(
        sharedCopy.journeyStrip.amend
      )
    })
  })
})

test.describe('germinal amend feature (draft)', () => {
  test('the amend path of a draft opens the germinal notification list', async ({
    page
  }) => {
    await signIn(page)
    await startNotificationFromList(page)
    const reference = journeyIdFromPage(page)

    await page.goto(notificationUrl(reference, 'amend'))

    await expectNotificationListOpen(page)
    await expect(page).toHaveURL(new RegExp(`${BASE}$`))
  })
})
