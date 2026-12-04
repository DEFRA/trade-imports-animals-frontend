import { expect, test } from '@playwright/test'
import {
  answerCommodities,
  answerOrigin,
  backLink,
  cancelAndReturnToHub,
  chooseTypeAheadOption,
  errorSummary,
  expectCommodityDetailsOpen,
  expectNoSeriousOrCriticalViolations,
  expectThreeSaveControls,
  journeyIdFromPage,
  saveAndContinue,
  saveAndReturnToHub,
  signIn,
  startNotificationFromList
} from '../../../../../../../../../fit/germinal-products-journey.js'
import {
  countriesOrigin,
  countryAndSubdivisionEntriesNamedWithCountry,
  portsOfEntry
} from '../../../../../../services/_capture/fixtures.js'
import { copy as sharedCopy } from '../../../../../../shared/copy.en.js'
import { copy as stripLabelCopy } from '../../flow/strip-label/copy/copy.en.js'
import { copy as captionCopy } from '../../flow/section-captions/copy/copy.en.js'
import { copy as commoditiesCopy } from '../commodities/copy/copy.en.js'
import { copy as hubCopy } from '../hub/copy/copy.en.js'
import { copy } from './copy/copy.en.js'

const france = countriesOrigin.find(({ code }) => code === 'FR')
const EXIT_PORT = portsOfEntry.find(({ code }) => code === 'GB DVR')
const IRELAND = countryAndSubdivisionEntriesNamedWithCountry().find(
  ({ code }) => code === 'IE'
)

const INTERNAL_MARKET = 'Internal market'

const PURPOSE_LABELS = [
  'Transfer of ownership - Sale/gift',
  'Breeding',
  'Research',
  'Production'
]

const reasonRadio = (page, name) =>
  page.getByRole('radio', { name, exact: true })

const importReasonTask = (page) =>
  page.getByRole('listitem').filter({
    has: page.getByText(hubCopy.rows.importReason.title, { exact: true })
  })

const purposeHints = [
  copy.purpose.hints['transfer-of-ownership-sale-gift'],
  copy.purpose.hints.breeding,
  copy.purpose.hints.research,
  copy.purpose.hints.production
]

const chooseTransitPort = (page) =>
  chooseTypeAheadOption(page, {
    label: copy.port.label,
    query: EXIT_PORT.code,
    optionName: `${EXIT_PORT.name} - ${EXIT_PORT.code}`,
    inputId: 'transitPortOfExit'
  })

const chooseTransitCountry = (page) =>
  chooseTypeAheadOption(page, {
    label: copy.country.label,
    query: IRELAND.name,
    optionName: IRELAND.name,
    inputId: 'transitDestinationCountry'
  })

test.beforeEach(async ({ page }) => {
  await signIn(page)
  await startNotificationFromList(page)
  await answerOrigin(page, france.name)
  await answerCommodities(page)
})

test.describe('germinal main import reason — the page and its refusals', () => {
  test('is headed Main import reason under the About the consignment caption with the legend visually hidden and the three save controls', async ({
    page
  }) => {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.title)
    await expect(page).toHaveTitle(
      `${copy.title} - ${sharedCopy.layout.serviceName} - GOV.UK`
    )
    await expect(
      page.getByText(captionCopy.sections.aboutTheConsignment, { exact: true })
    ).toBeVisible()
    await expect(page.getByRole('group', { name: copy.legend })).toBeAttached()
    await expect(page.locator('legend.govuk-visually-hidden')).toHaveText(
      copy.legend
    )
    await expectThreeSaveControls(page)
  })

  test('shows the germinal products label beside the reference in the status strip', async ({
    page
  }) => {
    const reference = journeyIdFromPage(page)

    await expect(page.locator('.app-journey-strip')).toContainText(
      `${stripLabelCopy.label} - ${reference}`
    )
  })

  test('goes Back to What are you importing?', async ({ page }) => {
    await backLink(page).click()

    await expect(
      page.getByRole('heading', {
        level: 1,
        name: commoditiesCopy.search.title
      })
    ).toBeVisible()
  })

  test('offers Internal market then Transit, each with its hint, and the three save controls', async ({
    page
  }) => {
    await expect(page.getByRole('radio')).toHaveCount(2)
    await expect(page.getByRole('radio').first()).toHaveAccessibleName(
      INTERNAL_MARKET
    )
    await expect(
      reasonRadio(page, INTERNAL_MARKET)
    ).toHaveAccessibleDescription(copy.reasonHints.internalMarket)
    await expect(reasonRadio(page, 'Transit')).toHaveAccessibleDescription(
      copy.reasonHints.transit
    )
    await expectThreeSaveControls(page)
    await expect(cancelAndReturnToHub(page)).toBeVisible()
  })

  test('reveals the four purposes in order with their hints under Internal market', async ({
    page
  }) => {
    await reasonRadio(page, INTERNAL_MARKET).check()

    const purposes = page.getByRole('group', {
      name: copy.purpose.legend
    })
    await expect(purposes.getByRole('radio')).toHaveCount(PURPOSE_LABELS.length)
    for (const [index, label] of PURPOSE_LABELS.entries()) {
      const purpose = purposes.getByRole('radio').nth(index)
      await expect(purpose).toHaveAccessibleName(label)
      await expect(purpose).toHaveAccessibleDescription(purposeHints[index])
    }
  })

  test('refuses Internal market with no purpose and shows the error in the summary and by the purposes', async ({
    page
  }) => {
    await reasonRadio(page, INTERNAL_MARKET).check()
    await saveAndContinue(page).click()

    await expect(
      errorSummary(page).getByRole('link', {
        name: copy.errors.purposeRequired
      })
    ).toBeVisible()
    await expect(
      page
        .getByRole('group', { name: copy.purpose.legend })
        .getByText(copy.errors.purposeRequired)
    ).toBeVisible()
  })

  test('reveals the port of exit then the destination country under Transit, each with Select one and no hint', async ({
    page
  }) => {
    await reasonRadio(page, 'Transit').check()

    const port = page.locator('input#transitPortOfExit')
    const country = page.locator('input#transitDestinationCountry')
    await expect(port).toHaveAttribute('placeholder', copy.port.selectText)
    await expect(country).toHaveAttribute(
      'placeholder',
      copy.country.selectText
    )
    await expect(port).toHaveAccessibleName(copy.port.label)
    await expect(country).toHaveAccessibleName(copy.country.label)
    await expect(port).toHaveAttribute(
      'aria-describedby',
      'transitPortOfExit__assistiveHint'
    )
    await expect(country).toHaveAttribute(
      'aria-describedby',
      'transitDestinationCountry__assistiveHint'
    )
    await expect(
      page.locator(
        'label[for=transitPortOfExit], label[for=transitDestinationCountry]'
      )
    ).toHaveText([copy.port.label, copy.country.label])
    await expect(page.locator('#transitPortOfExit-hint')).toHaveCount(0)
    await expect(page.locator('#transitDestinationCountry-hint')).toHaveCount(0)
  })

  test('refuses Transit with neither answered and lists both errors in order in the summary and by the fields', async ({
    page
  }) => {
    await reasonRadio(page, 'Transit').check()
    await saveAndContinue(page).click()

    await expect(errorSummary(page).getByRole('link')).toHaveText([
      copy.errors.portRequired,
      copy.errors.countryRequired
    ])
    await expect(
      page.locator('#transitPortOfExit-error, #transitPortOfExit-select-error')
    ).toContainText(copy.errors.portRequired)
    await expect(
      page.locator(
        '#transitDestinationCountry-error, #transitDestinationCountry-select-error'
      )
    ).toContainText(copy.errors.countryRequired)
  })

  test('has no serious or critical axe violations on first load and with its error', async ({
    page
  }) => {
    await expectNoSeriousOrCriticalViolations(page, 'Germinal import reason')
    await reasonRadio(page, INTERNAL_MARKET).check()
    await expectNoSeriousOrCriticalViolations(
      page,
      'Germinal import reason with the purposes open'
    )
    await saveAndContinue(page).click()
    await expect(errorSummary(page)).toBeVisible()
    await expectNoSeriousOrCriticalViolations(
      page,
      'Germinal import reason with its error'
    )
  })
})

test.describe('germinal main import reason — saving', () => {
  test('saves Internal market with a purpose, opens Commodity details, shows the answers again and marks the task Complete', async ({
    page
  }) => {
    const importReasonUrl = page.url()
    await reasonRadio(page, INTERNAL_MARKET).check()
    await reasonRadio(page, 'Breeding').check()
    await saveAndContinue(page).click()
    await expectCommodityDetailsOpen(page)

    await page.goto(importReasonUrl)

    await expect(reasonRadio(page, INTERNAL_MARKET)).toBeChecked()
    await expect(reasonRadio(page, 'Breeding')).toBeChecked()

    await cancelAndReturnToHub(page).click()

    await expect(importReasonTask(page)).toContainText(
      hubCopy.statuses.complete
    )
  })

  test('saves no reason when none is chosen, opens Commodity details and leaves the task To do', async ({
    page
  }) => {
    const importReasonUrl = page.url()
    await saveAndContinue(page).click()
    await expectCommodityDetailsOpen(page)

    await page.goto(importReasonUrl)

    await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)

    await cancelAndReturnToHub(page).click()

    await expect(importReasonTask(page)).toContainText(hubCopy.statuses.toDo)
  })

  test('refuses Save and return to overview with Internal market and no purpose, keeps Internal market chosen and saves nothing', async ({
    page
  }) => {
    const importReasonUrl = page.url()
    await reasonRadio(page, INTERNAL_MARKET).check()
    await saveAndReturnToHub(page).click()

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.title)
    await expect(errorSummary(page).getByRole('link')).toHaveText([
      copy.errors.purposeRequired
    ])
    await expect(
      page
        .getByRole('group', { name: copy.purpose.legend })
        .getByText(copy.errors.purposeRequired)
    ).toBeVisible()
    await expect(reasonRadio(page, INTERNAL_MARKET)).toBeChecked()

    await page.goto(importReasonUrl)

    await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
  })

  test('saves Transit with a port of exit and a destination country and opens Commodity details', async ({
    page
  }) => {
    await reasonRadio(page, 'Transit').check()
    await chooseTransitPort(page)
    await chooseTransitCountry(page)
    await saveAndContinue(page).click()

    await expectCommodityDetailsOpen(page)
  })

  test('returns to the overview with Main import reason Complete after Save and return to overview', async ({
    page
  }) => {
    await reasonRadio(page, INTERNAL_MARKET).check()
    await reasonRadio(page, 'Production').check()
    await saveAndReturnToHub(page).click()

    await expect(importReasonTask(page)).toContainText(
      hubCopy.statuses.complete
    )
  })
})
