import { expect, test } from '@playwright/test'
import {
  BASE,
  expectNoSeriousOrCriticalViolations,
  signIn,
  startNotificationFromList
} from '../../../../../../../../../fit/germinal-products-journey.js'
import { copy } from './copy/copy.en.js'
import { copy as sharedCopy } from '../../../../../../shared/copy.en.js'

test.describe('germinal products list', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await page.goto(BASE)
  })

  test('shows the Dashboard caption, the heading, an introduction naming germinal products and the start button', async ({
    page
  }) => {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.title)
    await expect(page.getByText(copy.body)).toContainText('germinal products')
    await expect(
      page.getByRole('button', { name: copy.startButton })
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: copy.notificationsHeading })
    ).toBeVisible()
  })

  test('offers the search and the sort with its Update sort button', async ({
    page
  }) => {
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

  test('has no serious or critical axe violations', async ({ page }) => {
    await expectNoSeriousOrCriticalViolations(page, 'Germinal products list')
  })
})
