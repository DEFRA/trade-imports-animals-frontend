import { copy as journeyEn } from '../journey-copy/copy/copy.en.js'
import { expect, test } from '@playwright/test'
import {
  ANOTHER_TAB_INTERNAL_REFERENCE,
  BASE,
  BOS_TAURUS_ROW,
  changeAnswerInAnotherTab,
  copyNotification,
  createAnsweredNotification,
  expectNoSeriousOrCriticalViolations,
  expectSpeciesSelected,
  journeyIdFromPage,
  labelFor,
  openFromOverviewRow,
  openNotificationView,
  signIn,
  startNotification,
  taskRow,
  urlUnderBase,
  values
} from '../../../../fit/journey.js'
import { copy as sharedCopy } from '../../../../../../shared/copy.en.js'
import { copy as additionalDetailsCopy } from '../additional-details/copy/copy.en.js'
import { copy as addressesCopy } from '../addresses/copy/copy.en.js'
import { copy as commoditiesCopy } from '../commodities/copy/copy.en.js'
import { copy as hubCopy } from '../hub/copy/copy.en.js'
import { copy as originCopy } from '../origin/copy/copy.en.js'
import { copy as transportCopy } from '../transport/copy/copy.en.js'

const expectRowStatus = (page, title, status) =>
  expect(taskRow(page, title)).toContainText(status)

const signInAndCopyAnAnsweredNotification = async (page) => {
  await signIn(page)
  const sourceReference = await createAnsweredNotification(page)
  await copyNotification(page, sourceReference)
  return sourceReference
}

test.describe('notification-actions feature', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('a copy pressed on the notification view after the notification changed in another tab leaves the trader on that view with the updated-notification banner and the changed answer', async ({
    page
  }) => {
    await startNotification(page)
    await openNotificationView(page)
    const reference = journeyIdFromPage(page)

    await changeAnswerInAnotherTab(page, reference)
    await page
      .getByRole('button', {
        name: journeyEn.notificationActions.copy.text,
        exact: true
      })
      .click()

    await expect(page).toHaveURL(
      urlUnderBase('/notifications/[^/]+/notification-view\\?staleAction=1')
    )
    await expect(
      page.getByText(sharedCopy.staleActionRejected.title)
    ).toBeVisible()
    await expect(page.getByText(ANOTHER_TAB_INTERNAL_REFERENCE)).toBeVisible()
  })

  test('a copy pressed on the notification list after the notification changed in another tab leaves the trader on the list with the updated-notification banner, the notification still listed and no new draft added', async ({
    page
  }) => {
    const sourceReference = await createAnsweredNotification(page)

    await changeAnswerInAnotherTab(page, sourceReference)
    await copyNotification(page, sourceReference)

    await expect(page).toHaveURL(urlUnderBase('\\?staleAction=1'))
    await expect(
      page.getByText(sharedCopy.staleActionRejected.title)
    ).toBeVisible()
    await expect(
      page.locator('.govuk-summary-card').getByRole('heading', { level: 3 })
    ).toHaveText([sourceReference])
    await expect(page.getByText('Draft', { exact: true })).toBeVisible()
  })
})

test.describe('notification-actions feature — a copy of an answered notification', () => {
  let sourceReference

  test.beforeEach(async ({ page }) => {
    sourceReference = await signInAndCopyAnAnsweredNotification(page)
  })

  test('copy creates a separate draft notification', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: hubCopy.title })
    ).toBeVisible()
    expect(journeyIdFromPage(page)).not.toBe(sourceReference)
    await expect(page.getByText('Draft', { exact: true })).toBeVisible()
  })

  test('copy leaves both source and copied notifications on the dashboard', async ({
    page
  }) => {
    const copiedReference = journeyIdFromPage(page)

    await page.goto(BASE)

    await expect(
      page.getByRole('heading', { name: sourceReference, exact: true })
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: copiedReference, exact: true })
    ).toBeVisible()
  })

  test('copied notification hub has no serious or critical axe violations', async ({
    page
  }) => {
    await expectNoSeriousOrCriticalViolations(page, 'Copied notification hub')
  })
})

test.describe('notification-actions feature — what a copy of an answered notification keeps and clears', () => {
  test.beforeEach(async ({ page }) => {
    await signInAndCopyAnAnsweredNotification(page)
  })

  test('copy shows the commodities and import reason tasks Complete and every other task, transit countries included, To do', async ({
    page
  }) => {
    for (const title of [
      hubCopy.rows.commodities.title,
      hubCopy.rows.importReason.title
    ]) {
      await expectRowStatus(page, title, hubCopy.statuses.complete)
    }
    for (const title of [
      hubCopy.rows.origin.title,
      hubCopy.rows.additionalDetails.title,
      hubCopy.rows.addresses.title,
      hubCopy.rows.consignmentDetails.title,
      hubCopy.rows.animalIdentification.title,
      hubCopy.rows.arrivalDetails.title,
      hubCopy.rows.transitCountries.title,
      hubCopy.rows.transporter.title,
      hubCopy.rows.documents.title
    ]) {
      await expectRowStatus(page, title, hubCopy.statuses.toDo)
    }
  })

  test('copy reads 0 animals and 0 packages on the overview, with no commodity line answered', async ({
    page
  }) => {
    await expect(
      page.getByRole('region', {
        name: hubCopy.commodityTotals.animalsRegionLabel
      })
    ).toContainText('0')
    await expect(
      page
        .getByRole('region', {
          name: hubCopy.commodityTotals.packagesRegionLabel
        })
        .getByText('0', { exact: true })
    ).toBeVisible()
  })

  test("copy's origin page shows the source's country of origin, an empty internal reference and no region of origin code answer chosen", async ({
    page
  }) => {
    await openFromOverviewRow(page, hubCopy.rows.origin.title)

    await expect(page.locator('select#countryOfOrigin-select')).toHaveValue(
      values.countryOfOrigin
    )
    await expect(
      page.getByLabel(originCopy.internalReference.label)
    ).toHaveValue('')
    const regionRequirement = page.getByRole('group', {
      name: originCopy.regionRequirement.legend
    })
    for (const answer of [
      originCopy.regionRequirement.yes,
      originCopy.regionRequirement.no
    ]) {
      await expect(
        regionRequirement.getByRole('radio', { name: answer, exact: true })
      ).not.toBeChecked()
    }
  })

  test("copy's commodity pages show the source's commodity, its selections and its selected species", async ({
    page
  }) => {
    await openFromOverviewRow(page, hubCopy.rows.commodities.title)

    await expectSpeciesSelected(page, BOS_TAURUS_ROW)

    await openFromOverviewRow(page, hubCopy.rows.consignmentDetails.title)

    await expect(
      page.getByRole('heading', {
        level: 3,
        name: labelFor(BOS_TAURUS_ROW.speciesLatinName)
      })
    ).toBeVisible()
    await expect(
      page.getByLabel(commoditiesCopy.consignmentDetails.animals.label)
    ).toHaveValue('')
  })

  test("copy's import reason page shows the source's main reason and its internal market purpose follow-up", async ({
    page
  }) => {
    await openFromOverviewRow(page, hubCopy.rows.importReason.title)

    await expect(
      page.getByRole('radio', { name: 'Internal market' })
    ).toBeChecked()
    await expect(page.getByRole('radio', { name: 'Breeding' })).toBeChecked()
  })

  test("copy's additional details page shows the source's certified-for answer and no unweaned animals answer chosen", async ({
    page
  }) => {
    await openFromOverviewRow(page, hubCopy.rows.additionalDetails.title)

    await expect(page.getByRole('radio', { name: 'Slaughter' })).toBeChecked()
    const unweaned = page.getByRole('group', {
      name: additionalDetailsCopy.unweaned.legend
    })
    for (const answer of [
      additionalDetailsCopy.unweaned.yes,
      additionalDetailsCopy.unweaned.no
    ]) {
      await expect(
        unweaned.getByRole('radio', { name: answer, exact: true })
      ).not.toBeChecked()
    }
  })

  test("copy's arrival details page shows the source's means of transport, with port of entry, arrival date, transport identification and transport document reference empty", async ({
    page
  }) => {
    await openFromOverviewRow(page, hubCopy.rows.arrivalDetails.title)

    await expect(
      page.getByLabel(transportCopy.portOfEntry.means.label, { exact: true })
    ).toHaveValue(values.meansOfTransport)
    for (const label of [
      transportCopy.portOfEntry.port.label,
      transportCopy.portOfEntry.arrivalDate.label,
      transportCopy.portOfEntry.identification.label,
      transportCopy.portOfEntry.documentReference.label
    ]) {
      await expect(page.getByLabel(label, { exact: true })).toHaveValue('')
    }
  })

  test("copy's addresses page shows the source's consignor and offers to add a CPH number", async ({
    page
  }) => {
    await openFromOverviewRow(page, hubCopy.rows.addresses.title)

    await expect(
      page.getByText(values.consignor.name, { exact: true })
    ).toBeVisible()
    await expect(
      page.getByRole('link', { name: addressesCopy.page.cph.add, exact: true })
    ).toBeVisible()
  })

  test('copy offers the transit countries page with no country chosen straight from the overview', async ({
    page
  }) => {
    await page
      .getByRole('link', {
        name: hubCopy.rows.transitCountries.title,
        exact: true
      })
      .click()

    await expect(
      page.getByRole('heading', { name: transportCopy.transitCountries.title })
    ).toBeVisible()
    await expect(page.getByRole('table')).toHaveCount(0)
  })
})
