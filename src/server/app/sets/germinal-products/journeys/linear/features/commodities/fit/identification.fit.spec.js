import { expect, test } from '@playwright/test'
import {
  backLink,
  dayLabel,
  expectCaptionAboveHeading,
  expectNoSeriousOrCriticalViolations,
  expectThreeSaveControls,
  errorSummary,
  followErrorLinkToField,
  openDatePicker,
  openIdentification,
  saveAndContinue,
  saveAndReturnToHub,
  signIn,
  withoutJavaScript
} from '../../../../../../../../../../fit/germinal-products-journey.js'
import { speciesLabel } from '../../../../../../../shared/commodity-search-page/species-label.js'
import { copy as sharedCopy } from '../../../../../../../shared/copy.en.js'
import { copy as captionCopy } from '../../../flow/section-captions/copy/copy.en.js'
import { copy as searchCopy } from '../copy/copy.en.js'
import { BOS_TAURUS_ROW } from '../test-support.js'

const copy = searchCopy.identification

const speciesName = speciesLabel(BOS_TAURUS_ROW)
const donor = (page) => page.getByLabel(copy.donorNameOrId.label)
const collectionDate = (page) => page.getByLabel(copy.collectionDate.label)
const productionDate = (page) => page.getByLabel(copy.productionDate.label)
const identificationMark = (page) =>
  page.getByLabel(copy.identificationMark.label)

const DONOR = 'Donor-7731'
const COLLECTION_DATE = '27/3/2026'
const PRODUCTION_DATE = '2/4/2026'
const MARK = 'MARK-5521'

const inlineErrorPattern = (message) => {
  const escaped = message.replaceAll(/[.*+?^${}()|[\]\\/]/g, String.raw`\$&`)
  return new RegExp(`Error:\\s+${escaped}$`)
}

const fillAnswers = async (page) => {
  await donor(page).fill(DONOR)
  await collectionDate(page).fill(COLLECTION_DATE)
  await productionDate(page).fill(PRODUCTION_DATE)
  await identificationMark(page).fill(MARK)
}

const expectAnswersShown = async (page) => {
  await expect(donor(page)).toHaveValue(DONOR)
  await expect(collectionDate(page)).toHaveValue(COLLECTION_DATE)
  await expect(productionDate(page)).toHaveValue(PRODUCTION_DATE)
  await expect(identificationMark(page)).toHaveValue(MARK)
}

test.describe('germinal Identification details', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openIdentification(page)
  })

  test('is titled and headed Identification details under the Description of the goods caption', async ({
    page
  }) => {
    await expect(page).toHaveTitle(
      `${copy.title} - ${sharedCopy.layout.serviceName} - GOV.UK`
    )
    await expectCaptionAboveHeading(page, {
      captionText: captionCopy.sections.descriptionOfTheGoods,
      headingName: copy.title
    })
  })

  test('keeps the species heading with a Change number of animals link to Commodity details', async ({
    page
  }) => {
    await expect(
      page.getByRole('heading', { level: 3, name: speciesName })
    ).toBeVisible()

    await page.getByRole('link', { name: copy.changeAnimalCount }).click()

    await expect(
      page.getByRole('heading', {
        level: 1,
        name: searchCopy.consignmentDetails.title
      })
    ).toBeVisible()
  })

  test('asks the four questions in order under one form heading and shows only the Selected commodities table', async ({
    page
  }) => {
    await expect(
      page.getByRole('heading', {
        level: 4,
        name: copy.formHeading(speciesName)
      })
    ).toBeVisible()
    await expect(page.getByRole('textbox')).toHaveCount(4)
    await expect(page.locator('main label')).toHaveText([
      copy.donorNameOrId.label,
      copy.collectionDate.label,
      copy.productionDate.label,
      copy.identificationMark.label
    ])
    await expect(page.getByRole('table')).toHaveCount(1)
  })

  test('heads the Selected commodities columns Commodity code, Species, Quantity (unit/pieces) and Actions and shows the saved quantity', async ({
    page
  }) => {
    const table = page.getByRole('table', {
      name: searchCopy.selectedCommodities.caption
    })

    await expect(table.getByRole('columnheader')).toHaveText([
      searchCopy.selectedCommodities.commodityCode,
      searchCopy.selectedCommodities.species,
      searchCopy.selectedCommodities.quantity,
      searchCopy.selectedCommodities.actionsHidden
    ])
    await expect(table.getByRole('row').nth(1)).toContainText('40')
  })

  test('offers the three save controls', async ({ page }) => {
    await expectThreeSaveControls(page)
  })

  test('saves the typed answers with Save and continue and shows them again on reopening', async ({
    page
  }) => {
    const identificationUrl = page.url()
    await fillAnswers(page)
    await saveAndContinue(page).click()
    await page.goto(identificationUrl)

    await expectAnswersShown(page)
  })

  test('saves the typed answers with Save and return to overview and shows them again on reopening', async ({
    page
  }) => {
    const identificationUrl = page.url()
    await fillAnswers(page)
    await saveAndReturnToHub(page).click()
    await page.goto(identificationUrl)

    await expectAnswersShown(page)
  })

  test('opens commodity search from Add another commodity and goes back to Identification details', async ({
    page
  }) => {
    await page
      .getByRole('link', { name: copy.addAnother, exact: true })
      .first()
      .click()

    await expect(
      page.getByRole('heading', { level: 1, name: searchCopy.search.title })
    ).toBeVisible()

    await backLink(page).click()

    await expect(
      page.getByRole('heading', { level: 1, name: copy.title })
    ).toBeVisible()
  })

  test('goes back to Commodity details', async ({ page }) => {
    await backLink(page).click()

    await expect(
      page.getByRole('heading', {
        level: 1,
        name: searchCopy.consignmentDetails.title
      })
    ).toBeVisible()
  })

  test('has no serious or critical axe violations on first load', async ({
    page
  }) => {
    await expectNoSeriousOrCriticalViolations(
      page,
      'Germinal Identification details'
    )
  })
})

test.describe('germinal Identification details dates and checks', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openIdentification(page)
  })

  test('takes each date as a single text input with the example hint, typed and saved with JavaScript off', async ({
    page,
    browser
  }) => {
    await withoutJavaScript(page, browser, async (plainPage) => {
      await expect(collectionDate(plainPage)).toHaveAccessibleDescription(
        copy.dateHint
      )
      await expect(productionDate(plainPage)).toHaveAccessibleDescription(
        copy.dateHint
      )
      await collectionDate(plainPage).fill(COLLECTION_DATE)
      await productionDate(plainPage).fill(PRODUCTION_DATE)
      await saveAndContinue(plainPage).click()
      await plainPage.goto(page.url())

      await expect(collectionDate(plainPage)).toHaveValue(COLLECTION_DATE)
      await expect(productionDate(plainPage)).toHaveValue(PRODUCTION_DATE)
    })
  })

  test('offers a Choose date calendar over each date that fills the input with the picked day', async ({
    page
  }) => {
    const today = new Date()
    const pickedDay = new Date(
      Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
    )
    const typedForm = `${today.getDate()}/${today.getMonth() + 1}/${today.getFullYear()}`

    for (const label of [
      copy.collectionDate.label,
      copy.productionDate.label
    ]) {
      const dialog = await openDatePicker(page, label)
      for (const name of [
        'Previous year',
        'Previous month',
        'Next month',
        'Next year',
        'Select',
        'Close'
      ]) {
        await expect(
          dialog.getByRole('button', { name, exact: true })
        ).toBeVisible()
      }
      await dialog
        .getByRole('button', { name: dayLabel(pickedDay), exact: true })
        .click()

      await expect(page.getByLabel(label)).toHaveValue(typedForm)
    }
  })

  test('lists several refused answers in field order, each linking to its own field with its message and typed value kept', async ({
    page
  }) => {
    const longText = 'x'.repeat(59)
    await donor(page).fill(longText)
    await collectionDate(page).fill('2026-09-01')
    await productionDate(page).fill('31/02/2026')
    await identificationMark(page).fill(longText)
    await saveAndContinue(page).click()

    await expect(page).toHaveTitle(/^Error: /)
    await expect(
      errorSummary(page).getByRole('heading', { name: 'There is a problem' })
    ).toBeVisible()
    await expect(errorSummary(page).getByRole('link')).toHaveText([
      copy.errors.donorNameOrIdMaxLength,
      copy.errors.collectionDateFormat,
      copy.errors.productionDateInvalid,
      copy.errors.identificationMarkMaxLength
    ])
    for (const [field, message, typed] of [
      [donor, copy.errors.donorNameOrIdMaxLength, longText],
      [collectionDate, copy.errors.collectionDateFormat, '2026-09-01'],
      [productionDate, copy.errors.productionDateInvalid, '31/02/2026'],
      [identificationMark, copy.errors.identificationMarkMaxLength, longText]
    ]) {
      await followErrorLinkToField(page, message, field(page))
      await expect(field(page)).toHaveAccessibleDescription(
        inlineErrorPattern(message)
      )
      await expect(field(page)).toHaveValue(typed)
    }
    await expectNoSeriousOrCriticalViolations(
      page,
      'Germinal Identification details with errors'
    )
  })
})
