import { expect, test } from '@playwright/test'
import {
  BASE,
  copyFromList,
  expectNotificationListOpen,
  journeyIdFromPage,
  notificationUrl,
  openNotificationView,
  quantityField,
  signIn,
  submitCompleteNotification,
  summaryRowOf,
  taskRow
} from '../../../../../../../../../fit/germinal-products-journey.js'
import { formSubmittedBy } from '../../../../../../../../../fit/notification-actions.js'
import { copy as stripLabelCopy } from '../../flow/strip-label/copy/copy.en.js'
import { copy as sharedCopy } from '../../../../../../shared/copy.en.js'
import { copy as commoditiesCopy } from '../commodities/copy/copy.en.js'
import { copy as hubCopy } from '../hub/copy/copy.en.js'
import { copy as reviewCopy } from '../check-answers/copy/copy.en.js'

const CHILLED = commoditiesCopy.consignmentDetails.temperature.options.chilled

const copyAsNewButton = (page) =>
  page.getByRole('button', {
    name: sharedCopy.notificationActions.copy.text,
    exact: true
  })

const openRowOf = async (page, title) => {
  await taskRow(page, title).getByRole('link').click()
}

const expectCopyOpenedAsDraft = async (page, sourceReference) => {
  await expect(page.getByRole('heading', { name: hubCopy.title })).toBeVisible()
  await expect(page).toHaveURL(new RegExp(`^[^?]*${BASE}/notifications/[^/]+$`))
  expect(journeyIdFromPage(page)).not.toBe(sourceReference)
  await expect(page.getByText('Draft', { exact: true })).toBeVisible()
}

test.describe('germinal notification-actions feature', () => {
  let sourceReference

  test.beforeEach(async ({ page }) => {
    await signIn(page)
    sourceReference = await submitCompleteNotification(page, {
      temperature: CHILLED
    })
  })

  test('Copy as new on the submitted view opens a new germinal draft on its overview', async ({
    page
  }) => {
    await openNotificationView(page, sourceReference)

    await copyAsNewButton(page).click()

    await expectCopyOpenedAsDraft(page, sourceReference)
    expect(journeyIdFromPage(page)).toMatch(/^GBN-AG-/)
  })

  test('Copy as new on the list card opens a new germinal draft on its overview', async ({
    page
  }) => {
    await page.goto(BASE)

    await copyFromList(page, sourceReference)

    await expectCopyOpenedAsDraft(page, sourceReference)
  })

  test('the copy keeps the temperature and what it is certified for, and gives the shipment answers again', async ({
    page
  }) => {
    await openNotificationView(page, sourceReference)
    await copyAsNewButton(page).click()

    for (const title of [
      hubCopy.rows.consignmentDetails.title,
      hubCopy.rows.identification.title,
      hubCopy.rows.arrivalDetails.title,
      hubCopy.rows.transporter.title,
      hubCopy.rows.documents.title
    ]) {
      await expect(taskRow(page, title)).toContainText(hubCopy.statuses.toDo)
    }

    await openRowOf(page, hubCopy.rows.consignmentDetails.title)
    await expect(page.getByRole('radio', { name: CHILLED })).toBeChecked()
    await expect(quantityField(page).first()).toHaveValue('')

    await page.goto(notificationUrl(journeyIdFromPage(page), ''))
    await page.getByRole('button', { name: hubCopy.reviewAndSubmit }).click()
    await expect(
      summaryRowOf(page, reviewCopy.rows.certifiedFor).getByRole('definition')
    ).toHaveText(stripLabelCopy.label)
  })

  test('the view header holds Amend and Delete as links and Copy as new in a form of its own', async ({
    page
  }) => {
    await openNotificationView(page, sourceReference)

    const amend = page.getByRole('button', {
      name: reviewCopy.viewHeader.amend,
      exact: true
    })
    const remove = page.getByRole('button', {
      name: sharedCopy.notificationActions.delete.text,
      exact: true
    })

    await expect(amend).toHaveAttribute(
      'href',
      notificationUrl(sourceReference, 'amend')
    )
    await expect(remove).toHaveAttribute(
      'href',
      notificationUrl(sourceReference, 'delete')
    )
    const { form, submitButtons } = await formSubmittedBy(copyAsNewButton(page))
    await expect(submitButtons).toHaveCount(1)
    await expect(form.locator('input[name="copyOrigin"]')).toHaveValue(
      'notification-view'
    )
  })

  test('a copy of a reference the store does not hold opens the germinal list with no draft made', async ({
    page
  }) => {
    await page.goto(BASE)
    const notificationsBefore = await page
      .getByRole('row')
      .filter({ hasText: 'GBN-AG-' })
      .count()
    const listCopyButton = page
      .getByRole('button', { name: sharedCopy.notificationActions.copy.text })
      .first()
    await page
      .locator('form')
      .filter({ has: listCopyButton })
      .evaluate((form) => {
        form.action = form.action.replace(
          /notifications\/[^/]+\/copy/,
          'notifications/GBN-AG-00-UNKNOWN/copy'
        )
      })

    await listCopyButton.click()

    await expectNotificationListOpen(page)
    await expect(
      page.getByRole('row').filter({ hasText: 'GBN-AG-' })
    ).toHaveCount(notificationsBefore)
  })
})
