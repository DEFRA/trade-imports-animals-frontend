import { expect, test } from '@playwright/test'
import {
  BASE,
  expectNoSeriousOrCriticalViolations,
  journeyIdFromPage,
  signIn,
  startAmendment,
  startNotificationFromList,
  submitCompleteNotification
} from '../../../../../../../../../fit/germinal-products-journey.js'
import { copy } from './copy/copy.en.js'
import { copy as sharedCopy } from '../../../../../../shared/copy.en.js'
import { copy as deleteCopy } from '../delete-notification/copy/copy.en.js'
import { copy as journeyEn } from '../journey-copy/copy/copy.en.js'

const PAGE_SIZE = 20
const STARTED_NOTIFICATIONS = PAGE_SIZE + 1
const CREATED_AT_ASCENDING_SORT = 'createdAt,asc'
const DISPLAY_DAY = /^\d{1,2} \w{3} \d{4}$/

const { journeyStrip } = sharedCopy
const { notificationActions } = journeyEn

const cardOf = (page, reference) =>
  page.locator('.govuk-summary-card').filter({
    has: page.getByRole('heading', { level: 3, name: reference, exact: true })
  })

const expectCard = async (page, reference, { status, actions }) => {
  const card = cardOf(page, reference)
  await expect(card.locator('.govuk-tag')).toHaveText(status)
  await expect(card.locator('.govuk-summary-card__action')).toHaveText(
    actions.map((action) => `${action} ${copy.actionHidden(reference)}`)
  )
}

const cardValueOf = (page, reference, key) =>
  cardOf(page, reference)
    .locator('.govuk-grid-column-one-third', {
      has: page.locator('dt', { hasText: key })
    })
    .locator('dd')

const startDraftFromList = async (page) => {
  await startNotificationFromList(page)
  const reference = journeyIdFromPage(page)
  await page.goto(BASE)
  return reference
}

test.describe('germinal products list', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await page.goto(BASE)
  })

  test('shows the Dashboard caption, the heading, an introduction naming germinal products, the start button, the search and the sort with its Update sort button', async ({
    page
  }) => {
    await expect(page.locator('main .govuk-caption-xl')).toHaveText('Dashboard')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.title)
    await expect(page.getByText(copy.body)).toContainText('germinal products')
    await expect(
      page.getByRole('button', { name: copy.startButton })
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: copy.notificationsHeading })
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: copy.search.heading })
    ).toBeVisible()
    await expect(page.getByLabel(copy.search.label)).toBeVisible()
    await expect(
      page.getByRole('button', { name: copy.search.button })
    ).toBeVisible()
    await expect(page.getByLabel(copy.sort.label)).toBeVisible()
    await expect(
      page.getByRole('button', { name: copy.sort.update })
    ).toBeVisible()
  })

  test('marks Dashboard as the current item and sends the service name and Dashboard to the germinal products list', async ({
    page
  }) => {
    const navigation = page.getByRole('navigation', {
      name: 'Menu'
    })
    await expect(
      navigation.getByRole('link', { name: 'Dashboard' })
    ).toHaveAttribute('aria-current', 'true')
    await expect(
      page.getByRole('link', { name: sharedCopy.layout.serviceName })
    ).toHaveAttribute('href', BASE)
    await expect(
      navigation.getByRole('link', { name: 'Dashboard' })
    ).toHaveAttribute('href', BASE)
  })

  test('lists a notification started from the list', async ({ page }) => {
    await startNotificationFromList(page)
    await page.goto(BASE)

    await expect(
      page.getByRole('heading', { level: 3, name: /^GBN-AG-/ })
    ).toHaveCount(1)
  })

  test('offers the four orders under Sort by with Arrival (newest to oldest) chosen until another is picked', async ({
    page
  }) => {
    const sort = page.getByLabel(copy.sort.label)
    await expect(sort.locator('option')).toHaveText([
      'Arrival (newest to oldest)',
      'Arrival (oldest to newest)',
      'Date created (newest to oldest)',
      'Date created (oldest to newest)'
    ])
    await expect(sort.locator('option:checked')).toHaveText(
      'Arrival (newest to oldest)'
    )

    await sort.selectOption(CREATED_AT_ASCENDING_SORT)
    await page.getByRole('button', { name: copy.sort.update }).click()

    await expect(
      page.getByLabel(copy.sort.label).locator('option:checked')
    ).toHaveText('Date created (oldest to newest)')
  })

  test('says no notifications have been started on an empty list, and No notifications found for a search that matches none', async ({
    page
  }) => {
    await expect(page.getByText(copy.emptyText)).toBeVisible()

    const reference = await startDraftFromList(page)
    await page.getByLabel(copy.search.label).fill('GBN-AG-26-ZZZZZZ')
    await page.getByRole('button', { name: copy.search.button }).click()

    await expect(page.getByText(copy.search.noResults)).toBeVisible()
    await expect(page.getByText(copy.emptyText)).toHaveCount(0)
    await expect(cardOf(page, reference)).toHaveCount(0)
  })

  test('has no serious or critical axe violations', async ({ page }) => {
    await expectNoSeriousOrCriticalViolations(page, 'Germinal products list')
  })
})

test.describe('germinal products list cards', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('a draft card shows its reference, the Draft tag and Resume, Copy as new and Delete', async ({
    page
  }) => {
    const reference = await startDraftFromList(page)

    await expectCard(page, reference, {
      status: journeyStrip.draft,
      actions: [
        copy.actions.resume,
        notificationActions.copy.text,
        notificationActions.delete.text
      ]
    })
  })

  test('a submitted card shows the Submitted tag, its date submitted and View, Amend, Copy as new and Delete', async ({
    page
  }) => {
    test.slow()
    const reference = await submitCompleteNotification(page)
    await page.goto(BASE)

    await expectCard(page, reference, {
      status: journeyStrip.submitted,
      actions: [
        copy.actions.view,
        copy.actions.amend,
        notificationActions.copy.text,
        notificationActions.delete.text
      ]
    })
    await expect(cardValueOf(page, reference, copy.table.submitted)).toHaveText(
      DISPLAY_DAY
    )
  })

  test('a card being amended shows the Amend tag and Resume, Copy as new, Cancel amendment and Delete', async ({
    page
  }) => {
    test.slow()
    const reference = await submitCompleteNotification(page)
    await startAmendment(page, reference)
    await page.goto(BASE)

    await expectCard(page, reference, {
      status: journeyStrip.amend,
      actions: [
        copy.actions.resume,
        notificationActions.copy.text,
        copy.actions.cancelAmend,
        notificationActions.delete.text
      ]
    })
  })

  test('deleting a notification from its card returns to the list under a banner saying it has been deleted', async ({
    page
  }) => {
    const reference = await startDraftFromList(page)

    await cardOf(page, reference)
      .getByRole('link', {
        name: `${notificationActions.delete.text} ${copy.actionHidden(reference)}`
      })
      .click()
    await page.getByRole('button', { name: deleteCopy.confirmButton }).click()

    const banner = page.locator('.govuk-notification-banner--success')
    await expect(banner).toContainText(notificationActions.delete.successTitle)
    await expect(banner).toContainText(notificationActions.delete.successBody)
    await expect(cardOf(page, reference)).toHaveCount(0)
  })
})

test.describe('germinal products list pages', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('counts the results on each page, and Next and Previous move between pages keeping the chosen sort', async ({
    page
  }) => {
    test.slow()
    await page.goto(BASE)
    for (let index = 0; index < STARTED_NOTIFICATIONS; index += 1) {
      await page.getByRole('button', { name: copy.startButton }).click()
      await page.goto(BASE)
    }
    await page
      .getByLabel(copy.sort.label)
      .selectOption(CREATED_AT_ASCENDING_SORT)
    await page.getByRole('button', { name: copy.sort.update }).click()

    await expect(
      page.getByText('Showing 1 to 20 of 21 Results', { exact: true })
    ).toBeVisible()
    await expect(
      page.getByRole('link', { name: copy.pagination.previous })
    ).toHaveCount(0)

    await page.getByRole('link', { name: copy.pagination.next }).click()

    await expect(page).toHaveURL(`${BASE}?page=2&sort=createdAt%2Casc`)
    await expect(
      page.getByText('Showing 21 of 21 Results', { exact: true })
    ).toBeVisible()
    await expect(
      page.getByRole('link', { name: copy.pagination.next })
    ).toHaveCount(0)

    await page.getByRole('link', { name: copy.pagination.previous }).click()

    await expect(page).toHaveURL(`${BASE}?sort=createdAt%2Casc`)
    await expect(
      page.getByText('Showing 1 to 20 of 21 Results', { exact: true })
    ).toBeVisible()
  })
})
