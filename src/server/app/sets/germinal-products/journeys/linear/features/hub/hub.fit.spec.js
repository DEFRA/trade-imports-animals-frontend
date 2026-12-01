import { expect, test } from '@playwright/test'
import {
  BASE,
  answerOrigin,
  backLink,
  expectNoSeriousOrCriticalViolations,
  journeyIdFromPage,
  signIn,
  startNotificationFromList,
  taskRow
} from '../../../../../../../../../fit/germinal-products-journey.js'
import { countriesOrigin } from '../../../../../../services/_capture/fixtures.js'
import { copy as originCopy } from '../origin/copy/copy.en.js'
import { copy } from './copy/copy.en.js'

const france = countriesOrigin.find(({ code }) => code === 'FR')

const openOverview = async (page) => {
  const reference = journeyIdFromPage(page)
  await page.goto(`${BASE}/notifications/${reference}`)
  await expect(page.getByRole('heading', { name: copy.title })).toBeVisible()
}

test.describe('germinal overview', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await startNotificationFromList(page)
    await answerOrigin(page, france.name)
  })

  test('is headed Overview over the one numbered section with the origin task complete', async ({
    page
  }) => {
    await openOverview(page)

    await expect(
      page.getByRole('heading', {
        level: 3,
        name: copy.groups['about-the-consignment']
      })
    ).toBeVisible()
    await expect(taskRow(page, copy.rows.origin.title)).toContainText(
      copy.statuses.complete
    )
  })

  test('opens origin from the task with Back to the overview', async ({
    page
  }) => {
    await openOverview(page)

    await page.getByRole('link', { name: copy.rows.origin.title }).click()
    await expect(
      page.getByRole('heading', { name: originCopy.title })
    ).toBeVisible()
    await backLink(page).click()

    await expect(page.getByRole('heading', { name: copy.title })).toBeVisible()
  })

  test('has no serious or critical axe violations', async ({ page }) => {
    await openOverview(page)

    await expectNoSeriousOrCriticalViolations(page, 'Germinal overview')
  })
})
