import { expect, test } from '@playwright/test'
import {
  BASE,
  answerOrigin,
  backLink,
  chooseCountryOfOrigin,
  expectNoSeriousOrCriticalViolations,
  journeyFormOf,
  journeyIdFromPage,
  openOverview,
  saveAndContinue,
  signIn,
  startNotificationFromList,
  startNotificationFromStart,
  taskRow
} from '../../../../../../../../../fit/germinal-products-journey.js'
import {
  countriesOrigin,
  countryAndSubdivisionEntriesNamedWithCountry
} from '../../../../../../services/_capture/fixtures.js'
import { copy as sharedCopy } from '../../../../../../shared/copy.en.js'
import { copy as stripLabelCopy } from '../../flow/strip-label/copy/copy.en.js'
import { copy as captionCopy } from '../../flow/section-captions/copy/copy.en.js'
import { copy as dashboardCopy } from '../dashboard/copy/copy.en.js'
import { copy as hubCopy } from '../hub/copy/copy.en.js'
import { copy } from './copy/copy.en.js'

const france = countriesOrigin.find(({ code }) => code === 'FR')

const COUNTRY_SELECT = 'select#countryOfOrigin-select'
const REGION_CODE = '75'
const INTERNAL_REFERENCE = 'Imports456GB'

const countryField = (page) =>
  page.getByLabel(copy.country.label, { exact: true })

const regionCodeField = (page) =>
  page.getByLabel(copy.regionCode.label, { exact: true })

test.describe('germinal origin', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await startNotificationFromList(page)
  })

  test('is headed Origin of the import under the About the consignment caption', async ({
    page
  }) => {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.title)
    await expect(
      page.getByText(captionCopy.sections.aboutTheConsignment, { exact: true })
    ).toBeVisible()
    await expect(page).toHaveTitle(
      `${copy.title} - ${sharedCopy.layout.serviceName} - GOV.UK`
    )
  })

  test('shows the Draft status and the germinal products label beside the reference', async ({
    page
  }) => {
    const reference = journeyIdFromPage(page)

    const strip = page.locator('.app-journey-strip')
    await expect(strip).toContainText(sharedCopy.journeyStrip.draft)
    await expect(strip).toContainText(`${stripLabelCopy.label} - ${reference}`)
  })

  test('asks the four answers with their hints and options', async ({
    page
  }) => {
    await expect(countryField(page)).toBeVisible()
    await expect(
      page.getByRole('group', { name: copy.regionRequirement.legend })
    ).toHaveAccessibleDescription(copy.regionRequirement.hint)
    await expect(
      page.getByRole('radio', { name: copy.regionRequirement.yes })
    ).toBeVisible()
    await expect(
      page.getByRole('radio', { name: copy.regionRequirement.no })
    ).toBeVisible()
    await expect(
      page.getByLabel(copy.internalReference.label)
    ).toHaveAccessibleDescription(copy.internalReference.hint)

    await page.getByRole('radio', { name: copy.regionRequirement.yes }).check()

    await expect(regionCodeField(page)).toHaveAccessibleDescription(
      copy.regionCode.hint
    )
  })

  test('offers Select a country, then every origin country and territory, each territory named with its country', async ({
    page
  }) => {
    const offered = await page
      .locator(`${COUNTRY_SELECT} option`)
      .evaluateAll((options) =>
        options.map((option) => ({
          code: option.value,
          name: option.textContent
        }))
      )

    expect(offered).toEqual([
      { code: '', name: copy.country.selectText },
      ...countryAndSubdivisionEntriesNamedWithCountry()
    ])
  })

  test('invites a search in the empty country box and says No countries found when nothing matches', async ({
    page
  }) => {
    await expect(countryField(page)).toHaveAttribute(
      'placeholder',
      copy.country.searchPlaceholder
    )

    await countryField(page).fill('zzzzzz')

    await expect(page.getByText(copy.country.noResults)).toBeVisible()
  })

  test('ends with Save and continue alone', async ({ page }) => {
    const form = journeyFormOf(page)

    await expect(form.getByRole('button')).toHaveText([
      sharedCopy.saveActions.saveAndContinue
    ])
    await expect(form.getByRole('link')).toHaveCount(0)
  })

  test('refuses Save and continue with no country and puts the error in the summary and the title', async ({
    page
  }) => {
    await page.getByRole('radio', { name: copy.regionRequirement.no }).check()
    await saveAndContinue(page).click()

    await expect(
      page.getByRole('link', { name: copy.errors.countryRequired })
    ).toBeVisible()
    await expect(page).toHaveTitle(
      `${sharedCopy.layout.errorTitlePrefix}${copy.title} - ${sharedCopy.layout.serviceName} - GOV.UK`
    )
  })

  test('keeps the saved answers when the page is opened again', async ({
    page
  }) => {
    const originUrl = page.url()

    await answerOrigin(page, france.name)
    await page.goto(originUrl)

    await expect(page.locator('input#countryOfOrigin')).toHaveValue(france.name)
    await expect(
      page.getByRole('radio', { name: copy.regionRequirement.no })
    ).toBeChecked()
  })

  test('shows all four saved answers again when the page is opened again, and marks the origin task Complete on the overview', async ({
    page
  }) => {
    const originUrl = page.url()

    await chooseCountryOfOrigin(page, france.name)
    await page.getByRole('radio', { name: copy.regionRequirement.yes }).check()
    await regionCodeField(page).fill(REGION_CODE)
    await page.getByLabel(copy.internalReference.label).fill(INTERNAL_REFERENCE)
    await saveAndContinue(page).click()
    await expect(page).not.toHaveURL(originUrl)
    await page.goto(originUrl)

    await expect(countryField(page)).toHaveValue(france.name)
    await expect(
      page.getByRole('radio', { name: copy.regionRequirement.yes })
    ).toBeChecked()
    await expect(regionCodeField(page)).toHaveValue(REGION_CODE)
    await expect(page.getByLabel(copy.internalReference.label)).toHaveValue(
      INTERNAL_REFERENCE
    )

    await openOverview(page)

    await expect(taskRow(page, hubCopy.rows.origin.title)).toContainText(
      hubCopy.statuses.complete
    )
  })

  test('goes Back to the germinal list when started from the list', async ({
    page
  }) => {
    await backLink(page).click()

    await expect(page).toHaveURL(BASE)
  })

  test('has no serious or critical axe violations on first load', async ({
    page
  }) => {
    await expectNoSeriousOrCriticalViolations(page, 'Germinal origin')
  })
})

test.describe('germinal origin as the first page', () => {
  test('opens first, under the new notification in the germinal products set, when a notification is started from the list', async ({
    page
  }) => {
    await signIn(page)
    await page.goto(BASE)

    await page.getByRole('button', { name: dashboardCopy.startButton }).click()

    await expect(page).toHaveURL(
      new RegExp(`${BASE}/notifications/[^/?]+/origin(\\?|$)`)
    )
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.title)
  })
})

test.describe('germinal origin opened from the overview', () => {
  test('goes Back to the overview, leaving the saved answers as they were', async ({
    page
  }) => {
    await signIn(page)
    await startNotificationFromList(page)
    await answerOrigin(page, france.name)
    await openOverview(page)
    const originTask = page.getByRole('link', {
      name: hubCopy.rows.origin.title
    })

    await originTask.click()
    await backLink(page).click()

    await expect(
      page.getByRole('heading', { level: 1, name: hubCopy.title })
    ).toBeVisible()

    await originTask.click()

    await expect(countryField(page)).toHaveValue(france.name)
    await expect(
      page.getByRole('radio', { name: copy.regionRequirement.no })
    ).toBeChecked()
  })
})

test.describe('germinal origin started from the start address', () => {
  test('goes Back to the type question for this notification', async ({
    page
  }) => {
    await signIn(page)
    await startNotificationFromStart(page)
    const reference = journeyIdFromPage(page)

    const url = new URL(await backLink(page).getAttribute('href'))

    expect(url.pathname).toBe('/notification-type')
    expect(url.searchParams.get('notification-id')).toBe(reference)
    expect(url.searchParams.get('current-notification-type')).toBe(
      'germinal-products'
    )
  })
})
