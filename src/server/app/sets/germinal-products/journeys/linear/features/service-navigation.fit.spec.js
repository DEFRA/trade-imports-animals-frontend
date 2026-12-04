import { expect, test } from '@playwright/test'

import {
  BASE,
  signIn,
  startNotificationFromList
} from '../../../../../../../../fit/germinal-products-journey.js'
import { copy as sharedCopy } from '../../../../../shared/copy.en.js'
import { copy as dashboardCopy } from './dashboard/copy/copy.en.js'

const { serviceName, serviceNavigation, phaseBanner, footer } =
  sharedCopy.layout
const ITEMS = [
  serviceNavigation.dashboard,
  serviceNavigation.addressBook,
  serviceNavigation.manageAccount,
  serviceNavigation.logOut
]
const PAGE_NOT_FOUND = sharedCopy.errorPage.notFound
const SERVICE_ROOT = '/'

const navigation = (page) =>
  page.getByRole('navigation', { name: serviceNavigation.menuButton })

const dashboardLink = (page) =>
  navigation(page).getByRole('link', { name: serviceNavigation.dashboard })

const serviceNameLink = (page) =>
  page.getByRole('link', { name: serviceName, exact: true })

const expectListOpen = async (page) => {
  await expect(page).toHaveURL(BASE)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    dashboardCopy.title
  )
  await expect(page.getByText(dashboardCopy.body)).toBeVisible()
}

const expectBannerAndFooter = async (page) => {
  const feedbackLink = page.getByRole('link', {
    name: phaseBanner.feedbackLinkText
  })
  const banner = page
    .locator('.govuk-phase-banner')
    .filter({ has: feedbackLink })
  await expect(banner.locator('.govuk-tag')).toHaveText(phaseBanner.tag)
  await expect(banner.getByText(phaseBanner.bodyPrefix)).toBeVisible()
  await expect(
    page
      .getByRole('contentinfo')
      .getByRole('link', { name: footer.accessibility })
  ).toBeVisible()
}

test.describe('germinal products service navigation', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('offers Dashboard, Address book, Manage account and Log out in that order, with Dashboard current on the list and inside a notification', async ({
    page
  }) => {
    await page.goto(BASE)
    await expect(navigation(page).getByRole('listitem')).toHaveText(ITEMS)
    await expect(dashboardLink(page)).toHaveAttribute('aria-current', 'true')

    await startNotificationFromList(page)
    await expect(navigation(page).getByRole('listitem')).toHaveText(ITEMS)
    await expect(dashboardLink(page)).toHaveAttribute('aria-current', 'true')
  })

  test('shows the Alpha banner with its feedback link and the footer on the list and inside a notification', async ({
    page
  }) => {
    await page.goto(BASE)
    await expectBannerAndFooter(page)

    await startNotificationFromList(page)
    await expectBannerAndFooter(page)
  })

  test('following the service name from inside a notification shows the germinal products list', async ({
    page
  }) => {
    await startNotificationFromList(page)
    await expect(serviceNameLink(page)).toHaveAttribute('href', BASE)

    await serviceNameLink(page).click()

    await expectListOpen(page)
  })

  test('following Dashboard from inside a notification shows the germinal products list', async ({
    page
  }) => {
    await startNotificationFromList(page)
    await expect(dashboardLink(page)).toHaveAttribute('href', BASE)

    await dashboardLink(page).click()

    await expectListOpen(page)
  })

  test('an address under the set that does not exist shows Page not found with the service name linking to the set', async ({
    page
  }) => {
    await page.goto(`${BASE}/no-such-page`)

    await expect(page.getByText(PAGE_NOT_FOUND, { exact: true })).toBeVisible()
    await expect(serviceNameLink(page)).toHaveAttribute('href', BASE)
  })

  test('an address under no set shows Page not found with the service name linking to the service root', async ({
    page
  }) => {
    await page.goto('/no-such-set')

    await expect(page.getByText(PAGE_NOT_FOUND, { exact: true })).toBeVisible()
    await expect(serviceNameLink(page)).toHaveAttribute('href', SERVICE_ROOT)
  })
})
