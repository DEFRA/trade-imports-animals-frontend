import { expect, test } from '@playwright/test'
import {
  answerCommodities,
  answerCommodityDetails,
  answerImportReason,
  answerOrigin,
  backLink,
  expectIdentificationOpen,
  expectNoSeriousOrCriticalViolations,
  expectNotificationListOpen,
  openOverview,
  pickEveryParty,
  quantityField,
  saveAndContinue,
  signIn,
  startNotificationFromList,
  taskRow
} from '../../../../../../../../../fit/germinal-products-journey.js'
import { countriesOrigin } from '../../../../../../services/_capture/fixtures.js'
import { copy as originCopy } from '../origin/copy/copy.en.js'
import { copy as commoditiesCopy } from '../commodities/copy/copy.en.js'
import { copy as addressesCopy } from '../addresses/copy/copy.en.js'
import { PARTIES } from '../addresses/parties.js'
import { copy } from './copy/copy.en.js'

const TOTAL_VALUE = '.app-commodity-total__value'

const france = countriesOrigin.find(({ code }) => code === 'FR')

const startWithOriginAnswered = async ({ page }) => {
  await signIn(page)
  await startNotificationFromList(page)
  await answerOrigin(page, france.name)
}

test.describe('germinal overview', () => {
  test.beforeEach(startWithOriginAnswered)

  test('is headed Overview over the five numbered sections, with origin Complete, and returns to the dashboard from its button', async ({
    page
  }) => {
    await openOverview(page)

    const sectionHeadings = page
      .getByRole('region', { name: copy.taskListHeading })
      .getByRole('heading', { level: 3 })
    await expect(sectionHeadings).toHaveText([
      copy.groups['about-the-consignment'],
      copy.groups['description-of-the-goods'],
      copy.groups['transport-and-arrival'],
      copy.groups.documents,
      copy.groups['consignment-parties']
    ])
    await expect(taskRow(page, copy.rows.origin.title)).toContainText(
      copy.statuses.complete
    )

    await page.getByRole('button', { name: copy.returnToDashboard }).click()
    await expectNotificationListOpen(page)
  })

  test('lists the origin, commodities, import reason, Commodity details, arrival, transport, documents and addresses tasks in that order', async ({
    page
  }) => {
    await openOverview(page)

    await expect(page.locator('.govuk-task-list__link')).toHaveText([
      copy.rows.origin.title,
      copy.rows.commodities.title,
      copy.rows.importReason.title,
      copy.rows.consignmentDetails.title,
      copy.rows.arrivalDetails.title,
      copy.rows.transporter.title,
      copy.rows.documents.title,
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
      copy.rows.arrivalDetails.title,
      copy.rows.transporter.title,
      copy.rows.documents.title,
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

  test('shows the Consignment addresses task under 5. Addresses with its hint, To do until all five addresses are given and Complete after', async ({
    page
  }) => {
    await openOverview(page)
    await expect(
      page
        .getByRole('region', { name: copy.groups['consignment-parties'] })
        .getByRole('link', { name: copy.rows.addresses.title })
    ).toBeVisible()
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
})

test.describe('germinal overview totals, regions, buttons and accessibility', () => {
  test.beforeEach(startWithOriginAnswered)

  test('has no serious or critical axe violations', async ({ page }) => {
    await openOverview(page)

    await expectNoSeriousOrCriticalViolations(page, 'Germinal overview')
  })

  test('shows Your commodities with only the Quantity summary then Packages summary regions, both reading 0 before any quantity is given', async ({
    page
  }) => {
    await openOverview(page)

    const totals = copy.commodityTotals
    const yourCommodities = page.getByRole('region', { name: totals.heading })
    await expect(yourCommodities).toBeVisible()
    const cards = yourCommodities.getByRole('region')
    await expect(cards).toHaveCount(2)
    await expect(cards.first()).toHaveAccessibleName(totals.quantityRegionLabel)
    await expect(cards.last()).toHaveAccessibleName(totals.packagesRegionLabel)
    const quantityCard = page.getByRole('region', {
      name: totals.quantityRegionLabel
    })
    await expect(quantityCard).toContainText(totals.quantityLabel)
    await expect(quantityCard).toContainText(totals.quantityCaption)
    await expect(quantityCard.locator(TOTAL_VALUE)).toHaveText('0')
    const packagesCard = page.getByRole('region', {
      name: totals.packagesRegionLabel
    })
    await expect(packagesCard).toContainText(totals.packagesLabel)
    await expect(packagesCard).toContainText(totals.packagesCaption)
    await expect(packagesCard.locator(TOTAL_VALUE)).toHaveText('0')
  })

  test('names Your commodities, the task list and each numbered section as regions by their headings', async ({
    page
  }) => {
    await openOverview(page)

    await expect(
      page.getByRole('region', { name: copy.commodityTotals.heading })
    ).toBeVisible()
    await expect(
      page.getByRole('region', { name: copy.taskListHeading })
    ).toBeVisible()
    for (const heading of Object.values(copy.groups)) {
      await expect(page.getByRole('region', { name: heading })).toBeVisible()
    }
  })

  test('offers Review and submit then Return to dashboard, under the browser title Overview - Import notification service - GOV.UK', async ({
    page
  }) => {
    await openOverview(page)

    await expect(page.locator('.govuk-button-group .govuk-button')).toHaveText([
      copy.reviewAndSubmit,
      copy.returnToDashboard
    ])
    await expect(page).toHaveTitle(
      'Overview - Import notification service - GOV.UK'
    )
  })

  test('has the browser title Overview - Import notification service - GOV.UK', async ({
    page
  }) => {
    await openOverview(page)

    await expect(page).toHaveTitle(
      'Overview - Import notification service - GOV.UK'
    )
  })

  test('has no serious or critical axe violations with the totals at zero, then totals the quantity and packages entered on Commodity details with none either', async ({
    page
  }) => {
    await openOverview(page)
    await expectNoSeriousOrCriticalViolations(
      page,
      'Germinal overview with the totals at zero'
    )
    await page.getByRole('link', { name: copy.rows.commodities.title }).click()
    await answerCommodities(page)
    await answerImportReason(page)
    await quantityField(page).first().fill('12')
    await page
      .getByLabel(commoditiesCopy.consignmentDetails.packages.label)
      .first()
      .fill('3')
    await saveAndContinue(page).click()
    await openOverview(page)

    await expect(
      page
        .getByRole('region', { name: copy.commodityTotals.quantityRegionLabel })
        .locator(TOTAL_VALUE)
    ).toHaveText('12')
    await expect(
      page
        .getByRole('region', { name: copy.commodityTotals.packagesRegionLabel })
        .locator(TOTAL_VALUE)
    ).toHaveText('3')
    await expectNoSeriousOrCriticalViolations(
      page,
      'Germinal overview with totals'
    )
  })
})
