import { expect, test } from '@playwright/test'
import {
  backLink,
  errorSummary,
  expectCaptionAboveHeading,
  expectIdentificationOpen,
  expectNoSeriousOrCriticalViolations,
  openCommodityDetails,
  saveAndContinue,
  signIn
} from '../../../../../../../../../../fit/germinal-products-journey.js'
import { copy as sharedCopy } from '../../../../../../../shared/copy.en.js'
import { copy as captionCopy } from '../../../flow/section-captions/copy/copy.en.js'
import { copy as importReasonCopy } from '../../import-reason/copy/copy.en.js'
import { copy as searchCopy } from '../copy/copy.en.js'

const copy = searchCopy.consignmentDetails

const quantity = (page) => page.getByLabel(copy.quantity.label, { exact: true })
const packages = (page) => page.getByLabel(copy.packages.label, { exact: true })
const weight = (page) =>
  page.getByLabel(copy.totalGrossWeight.label, { exact: true })
const temperature = (page, option) =>
  page.getByRole('radio', { name: option, exact: true })

test.describe('germinal Commodity details', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openCommodityDetails(page)
  })

  test('shows the caption, heading, Selected commodities table, Add another commodity, the species questions and the Temperature question', async ({
    page
  }) => {
    await expectCaptionAboveHeading(page, {
      captionText: captionCopy.sections.descriptionOfTheGoods,
      headingName: copy.title
    })
    await expect(
      page.getByRole('table', {
        name: searchCopy.selectedCommodities.caption
      })
    ).toContainText('Bos taurus (Domestic Cattle)')
    await expect(
      page.getByRole('link', { name: copy.addAnother })
    ).toBeVisible()
    await expect(page).toHaveTitle(
      `${copy.title} - ${sharedCopy.layout.serviceName} - GOV.UK`
    )
    await expect(quantity(page)).toBeVisible()
    await expect(packages(page)).toBeVisible()
    await expect(weight(page)).toBeVisible()
    await expect(page.getByText(copy.totalGrossWeight.suffix)).toBeVisible()
    await expect(
      page.getByRole('group', { name: copy.temperature.legend })
    ).toBeVisible()
    await expect(page.getByText(copy.temperature.hint)).toBeVisible()
    await expect(page.getByRole('radio')).toHaveCount(
      Object.keys(copy.temperature.options).length
    )
  })

  test('asks the species questions, then the Temperature question behind a section break offering Ambient, Chilled and Frozen in that order', async ({
    page
  }) => {
    await expect(
      page.locator('form').locator('.govuk-label, .govuk-fieldset__legend')
    ).toHaveText([
      copy.quantity.label,
      copy.packages.label,
      copy.totalGrossWeight.label,
      copy.temperature.legend,
      copy.temperature.options.ambient,
      copy.temperature.options.chilled,
      copy.temperature.options.frozen
    ])
    await expect(
      page
        .locator('hr.govuk-section-break--visible + .govuk-form-group')
        .getByRole('group', { name: copy.temperature.legend })
    ).toBeVisible()
  })

  test('shows each refused answer under There is a problem and after the Error: prefix directly above its field', async ({
    page
  }) => {
    await packages(page).fill('x')
    await weight(page).fill('0')
    await saveAndContinue(page).click()

    await expect(
      errorSummary(page).getByRole('heading', {
        name: sharedCopy.errorSummary.title
      })
    ).toBeVisible()
    await expect(page.locator('#quantity-0-error')).toHaveText(
      `Error: ${copy.errors.quantityRequired}`
    )
    await expect(page.locator('#numberOfPackages-0-error')).toHaveText(
      `Error: ${copy.errors.packagesWholeNumber}`
    )
    await expect(page.locator('#totalGrossWeight-0-error')).toHaveText(
      `Error: ${copy.errors.totalGrossWeightInvalid}`
    )
    await expect(page.locator('#quantity-0-error + #quantity-0')).toBeVisible()
    await expect(
      page.locator('#numberOfPackages-0-error + #numberOfPackages-0')
    ).toBeVisible()
    await expect(
      page.locator(
        '#totalGrossWeight-0-error + .govuk-input__wrapper #totalGrossWeight-0'
      )
    ).toBeVisible()
    await expect(weight(page)).toHaveValue('0')
  })

  test('goes back to Main import reason', async ({ page }) => {
    await backLink(page).click()

    await expect(
      page.getByRole('heading', { level: 1, name: importReasonCopy.title })
    ).toBeVisible()
  })

  test('has no serious or critical axe violations on first load', async ({
    page
  }) => {
    await expectNoSeriousOrCriticalViolations(
      page,
      'Germinal Commodity details'
    )
  })

  test('lists the quantity, packages and weight errors in that order, links each to its field, keeps what was typed and has no serious or critical axe violations', async ({
    page
  }) => {
    await quantity(page).fill('x')
    await packages(page).fill('0')
    await weight(page).fill('abc')
    await saveAndContinue(page).click()

    await expect(errorSummary(page).getByRole('link')).toHaveText([
      copy.errors.quantityWholeNumber,
      copy.errors.packagesWholeNumber,
      copy.errors.totalGrossWeightInvalid
    ])
    await errorSummary(page)
      .getByRole('link', { name: copy.errors.totalGrossWeightInvalid })
      .click()
    await expect(weight(page)).toBeFocused()
    await expect(quantity(page)).toHaveValue('x')
    await expect(packages(page)).toHaveValue('0')
    await expect(weight(page)).toHaveValue('abc')
    await expect(page.locator('#totalGrossWeight-0-error')).toContainText(
      copy.errors.totalGrossWeightInvalid
    )
    await expectNoSeriousOrCriticalViolations(
      page,
      'Germinal Commodity details with errors'
    )
  })

  test('saves the answers, opens the Identification details page and shows the answers again', async ({
    page
  }) => {
    const commodityDetailsUrl = page.url()
    await quantity(page).fill('40')
    await packages(page).fill('2')
    await weight(page).fill(' 24.50 ')
    await temperature(page, copy.temperature.options.chilled).check()
    await saveAndContinue(page).click()

    await expectIdentificationOpen(page)

    await page.goto(commodityDetailsUrl)

    await expect(quantity(page)).toHaveValue('40')
    await expect(packages(page)).toHaveValue('2')
    await expect(weight(page)).toHaveValue('24.50')
    await expect(
      temperature(page, copy.temperature.options.chilled)
    ).toBeChecked()
  })

  test('saves with only a quantity', async ({ page }) => {
    await quantity(page).fill('1000')
    await saveAndContinue(page).click()

    await expectIdentificationOpen(page)
    await expect(page.locator('.govuk-error-summary')).toHaveCount(0)
  })

  test('opens What are you importing? from Add another commodity and returns here with the saved quantity kept', async ({
    page
  }) => {
    const commodityDetailsUrl = page.url()
    await quantity(page).fill('12')
    await saveAndContinue(page).click()
    await page.goto(commodityDetailsUrl)

    await page.getByRole('link', { name: copy.addAnother }).click()
    await expect(
      page.getByRole('heading', { level: 1, name: searchCopy.search.title })
    ).toBeVisible()
    await saveAndContinue(page).click()

    await expect(
      page.getByRole('heading', { level: 1, name: copy.title })
    ).toBeVisible()
    await expect(quantity(page)).toHaveValue('12')
  })
})
