import { expect, test } from '@playwright/test'
import {
  amendFromList,
  deleteFromReview
} from '../../../../../../../../../fit/notification-actions.js'

import {
  amendTarget,
  BASE,
  expectNoSeriousOrCriticalViolations,
  journeyIdFromPage,
  journeyUrl,
  rowFor,
  signIn,
  startNotification,
  startNotificationAtOrigin,
  submitCompleteNotification
} from '../../../../../../../../../fit/live-animals-journey.js'
import { copy as dashboardCopy } from '../dashboard/copy/copy.en.js'
import { copy as originCopy } from '../origin/copy/copy.en.js'
import { copy as sharedCopy } from '../../../../../../shared/copy.en.js'
import { copy } from './copy/copy.en.js'

const NOT_APPLICABLE = sharedCopy.notApplicable
const VIEW_SLUG = 'notification-view'

test.describe('delete-notification feature', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await startNotification(page)
    const reference = journeyIdFromPage(page)
    await page.goto(BASE)
    await page
      .getByRole('link', {
        name: `Delete ${dashboardCopy.actionHidden(reference)}`
      })
      .click()
  })

  test('shows the summary rows, the sentence, the warning and the controls to confirm or go back', async ({
    page
  }) => {
    const reference = journeyIdFromPage(page)
    const viewUrl = journeyUrl(page, VIEW_SLUG)

    await expect(page.getByRole('heading', { name: copy.title })).toBeVisible()
    await expect(
      rowFor(page, copy.referenceNumberLabel).getByText(reference)
    ).toBeVisible()
    await expect(
      rowFor(page, copy.commodityLabel).getByText(NOT_APPLICABLE)
    ).toBeVisible()
    await expect(
      rowFor(page, copy.numberLabel).getByText(NOT_APPLICABLE)
    ).toBeVisible()
    await expect(
      rowFor(page, copy.originLabel).getByText('France')
    ).toBeVisible()
    await expect(page.getByText(copy.question)).toBeVisible()
    await expect(page.getByText(copy.warning)).toBeVisible()
    await expect(
      page.getByRole('button', { name: copy.confirmButton })
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: copy.confirmButton })
    ).toHaveClass(/govuk-button--warning/)
    await expect(page.getByRole('link', { name: copy.noLink })).toHaveAttribute(
      'href',
      viewUrl
    )
    await expect(
      page.getByRole('link', { name: sharedCopy.layout.back, exact: true })
    ).toHaveAttribute('href', viewUrl)
  })

  test('the content column holds the heading, the summary list, the sentence, the warning and the button group, with nothing above the heading', async ({
    page
  }) => {
    const contentColumn = page.locator('.govuk-grid-column-two-thirds')
    const heading = page.getByRole('heading', { name: copy.title, level: 1 })
    const children = contentColumn.locator('> *')

    await expect(heading.locator('xpath=preceding-sibling::*')).toHaveCount(0)
    await expect(children).toHaveCount(5)
    await expect(children.nth(1)).toHaveClass(/govuk-summary-list/)
    await expect(children.nth(2)).toHaveText(copy.question)
    await expect(children.nth(3)).toHaveText(copy.warning)
    await expect(children.nth(4)).toHaveJSProperty('tagName', 'FORM')
    await expect(children.nth(4).locator('.govuk-button-group')).toHaveCount(1)
  })

  test('No, cancel returns to the notification view and keeps the notification', async ({
    page
  }) => {
    const reference = journeyIdFromPage(page)

    await page.getByRole('link', { name: copy.noLink }).click()

    await expect(page).toHaveURL(journeyUrl(page, VIEW_SLUG))
    await expect(
      page.getByRole('heading', { name: reference, exact: true })
    ).toBeVisible()
  })

  test('confirmation removes the notification and shows the success banner', async ({
    page
  }) => {
    const reference = journeyIdFromPage(page)

    await page.getByRole('button', { name: copy.confirmButton }).click()

    await expect(page).toHaveURL(`${BASE}?deleted=1`)
    await expect(
      page.getByText(sharedCopy.notificationActions.delete.successTitle)
    ).toBeVisible()
    await expect(
      page.getByText(sharedCopy.notificationActions.delete.successBody)
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: reference, exact: true })
    ).toHaveCount(0)
  })

  test('confirmation page has no serious or critical axe violations', async ({
    page
  }) => {
    await expectNoSeriousOrCriticalViolations(page, 'Delete notification')
  })
})

test.describe('delete-notification feature (draft with no answer entered)', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await startNotificationAtOrigin(page)
  })

  test('shows "Not applicable" in the Origin row, and its Back link and No, cancel link both land on the journey’s first question, leaving the notification there', async ({
    page
  }) => {
    const reference = journeyIdFromPage(page)
    const originUrl = journeyUrl(page, 'origin')
    const viewUrl = journeyUrl(page, VIEW_SLUG)
    await page.goto(journeyUrl(page, 'delete'))

    await expect(page.getByRole('heading', { name: copy.title })).toBeVisible()
    await expect(
      rowFor(page, copy.originLabel).getByText(NOT_APPLICABLE)
    ).toBeVisible()
    await expect(page.getByRole('link', { name: copy.noLink })).toHaveAttribute(
      'href',
      viewUrl
    )
    await expect(
      page.getByRole('link', { name: sharedCopy.layout.back, exact: true })
    ).toHaveAttribute('href', viewUrl)

    await page.getByRole('link', { name: copy.noLink }).click()

    await expect(page).toHaveURL(originUrl)
    await expect(
      page.getByRole('heading', { name: originCopy.title })
    ).toBeVisible()
    await page.goto(journeyUrl(page, 'delete'))
    await expect(page.getByRole('heading', { name: copy.title })).toBeVisible()
    expect(journeyIdFromPage(page)).toBe(reference)
  })
})

test.describe('delete-notification feature (amending)', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    const reference = await submitCompleteNotification(page)
    await amendFromList(page, reference, amendTarget)
    await deleteFromReview(page, copy.title)
  })

  test('shows no status tag, reference or Cancel amend control above the heading and still offers the confirm button, which removes the notification', async ({
    page
  }) => {
    const reference = journeyIdFromPage(page)
    const heading = page.getByRole('heading', { name: copy.title, level: 1 })

    await expect(heading.locator('xpath=preceding-sibling::*')).toHaveCount(0)

    await page.getByRole('button', { name: copy.confirmButton }).click()

    await expect(page).toHaveURL(`${BASE}?deleted=1`)
    await expect(
      page.getByRole('heading', { name: reference, exact: true })
    ).toHaveCount(0)
  })
})

test.describe('delete-notification feature (submitted)', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    const reference = await submitCompleteNotification(page)
    await page.goto(BASE)
    await page
      .getByRole('link', {
        name: `Delete ${dashboardCopy.actionHidden(reference)}`
      })
      .click()
  })

  test('confirmation removes a submitted notification carrying address-book parties', async ({
    page
  }) => {
    await page.getByRole('button', { name: copy.confirmButton }).click()

    await expect(page).toHaveURL(`${BASE}?deleted=1`)
    await expect(
      page.getByText(sharedCopy.notificationActions.delete.successTitle)
    ).toBeVisible()
  })
})
