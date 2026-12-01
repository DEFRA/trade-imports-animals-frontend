import { expect, test } from '@playwright/test'
import {
  BASE,
  answerCommodities,
  answerCommodityDetails,
  answerImportReason,
  answerOrigin,
  backLink,
  expectIdentificationOpen,
  expectNoSeriousOrCriticalViolations,
  journeyIdFromPage,
  pickEveryParty,
  signIn,
  startNotificationFromList,
  taskRow
} from '../../../../../../../../../fit/germinal-products-journey.js'
import { countriesOrigin } from '../../../../../../services/_capture/fixtures.js'
import { copy as originCopy } from '../origin/copy/copy.en.js'
import { copy as addressesCopy } from '../addresses/copy/copy.en.js'
import { PARTIES } from '../addresses/parties.js'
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

  test('is headed Overview over the 1. About the consignment, 2. Description of the goods and 5. Addresses sections', async ({
    page
  }) => {
    await openOverview(page)

    const sectionHeadings = page.getByRole('heading', { level: 3 })
    await expect(sectionHeadings).toHaveText([
      copy.groups['about-the-consignment'],
      copy.groups['description-of-the-goods'],
      copy.groups['consignment-parties']
    ])
    await expect(taskRow(page, copy.rows.origin.title)).toContainText(
      copy.statuses.complete
    )
  })

  test('lists the origin, commodities, import reason, Commodity details and addresses tasks in that order', async ({
    page
  }) => {
    await openOverview(page)

    await expect(page.locator('.govuk-task-list__link')).toHaveText([
      copy.rows.origin.title,
      copy.rows.commodities.title,
      copy.rows.importReason.title,
      copy.rows.consignmentDetails.title,
      copy.rows.addresses.title
    ])
  })

  test('lists the Identification details task after Commodity details once Commodity details is saved, and opens its page', async ({
    page
  }) => {
    await answerCommodities(page)
    await answerImportReason(page)
    await answerCommodityDetails(page)
    await openOverview(page)

    await expect(page.locator('.govuk-task-list__link')).toHaveText([
      copy.rows.origin.title,
      copy.rows.commodities.title,
      copy.rows.importReason.title,
      copy.rows.consignmentDetails.title,
      copy.rows.identification.title,
      copy.rows.addresses.title
    ])

    await page
      .getByRole('link', { name: copy.rows.identification.title })
      .click()
    await expectIdentificationOpen(page)
  })

  test('shows the What are you importing? and Main import reason tasks To do until answered and Complete after', async ({
    page
  }) => {
    await openOverview(page)
    await expect(taskRow(page, copy.rows.commodities.title)).toContainText(
      copy.statuses.toDo
    )
    await expect(taskRow(page, copy.rows.importReason.title)).toContainText(
      copy.statuses.toDo
    )

    await page.getByRole('link', { name: copy.rows.commodities.title }).click()
    await answerCommodities(page)
    await answerImportReason(page)
    await openOverview(page)

    await expect(taskRow(page, copy.rows.commodities.title)).toContainText(
      copy.statuses.complete
    )
    await expect(taskRow(page, copy.rows.importReason.title)).toContainText(
      copy.statuses.complete
    )
  })

  test('shows the Consignment addresses task with its hint, To do until all five addresses are given and Complete after', async ({
    page
  }) => {
    await openOverview(page)
    const addressesRow = taskRow(page, copy.rows.addresses.title)
    await expect(addressesRow).toContainText(copy.rows.addresses.hint)
    await expect(addressesRow).toContainText(copy.statuses.toDo)

    await page.getByRole('link', { name: copy.rows.addresses.title }).click()
    await pickEveryParty(page, PARTIES)
    await openOverview(page)

    await expect(taskRow(page, copy.rows.addresses.title)).toContainText(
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

  test('opens the consignment addresses page from its task', async ({
    page
  }) => {
    await openOverview(page)

    await page.getByRole('link', { name: copy.rows.addresses.title }).click()

    await expect(
      page.getByRole('heading', { level: 1, name: addressesCopy.page.title })
    ).toBeVisible()
  })

  test('has no serious or critical axe violations', async ({ page }) => {
    await openOverview(page)

    await expectNoSeriousOrCriticalViolations(page, 'Germinal overview')
  })
})
