import { expect, test } from '@playwright/test'
import {
  backLink,
  continueTransporterType,
  errorSummaryLinks,
  expectCaptionAboveHeading,
  expectDocumentsOpen,
  expectTransportersOpen,
  journeyFormOf,
  openTransporters,
  openTransporterType,
  saveAndContinue,
  signIn,
  values
} from '../../../../../../../../../../fit/germinal-products-journey.js'
import {
  COMMERCIAL,
  PRIVATE
} from '../../../../../../../services/transporters/index.js'
import {
  fillCommercialTransporter,
  fillPrivateTransporter,
  validCommercialTransporter,
  validPrivateTransporter
} from '../../../../../../../../../../fit/transporter-forms.js'
import { CYA_SLUG } from '../../../../../../../shared/kit.js'
import { copy as captionCopy } from '../../../flow/section-captions/copy/copy.en.js'
import { copy } from '../copy/copy.en.js'

const addTransporterOfType = async (page, optionText, details, fill) => {
  await openTransporterType(page)
  await page.getByRole('radio', { name: optionText }).check()
  await continueTransporterType(page).click()
  await expect(page.getByRole('heading', { name: details.title })).toBeVisible()
  await fill(page)
  await saveAndContinue(page).click()
  await expectTransportersOpen(page)
}

const transporterTypeOptions = (page) =>
  page.locator('input[name="transporterType"]')

const expectRefusedWithTypeRequired = async (page) => {
  const message = copy.transporterAdd.errors.transporterTypeRequired
  const link = errorSummaryLinks(page, message)
  await expect(link).toBeVisible()

  const radios = page.getByRole('group', { name: copy.transporterAdd.title })
  await expect(radios).toHaveAccessibleDescription(`Error: ${message}`)
  const inlineMessage = page.locator('.govuk-error-message')
  expect((await inlineMessage.boundingBox()).y).toBeLessThan(
    (await transporterTypeOptions(page).first().boundingBox()).y
  )

  await link.click()
  await expect(transporterTypeOptions(page).first()).toBeFocused()
}

test.describe('germinal transporters', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('heads the transporter list with its caption and offers a transporter to add', async ({
    page
  }) => {
    await openTransporters(page)

    await expectCaptionAboveHeading(page, {
      captionText: captionCopy.sections.transportAndArrival,
      headingName: copy.transporters.title
    })
    await expect(
      page.getByRole('button', { name: copy.transporters.add })
    ).toBeVisible()
  })

  test('chooses a listed transporter and moves on to the documents page', async ({
    page
  }) => {
    await openTransporters(page)

    await page
      .getByRole('radio', { name: values.commercialTransporter.name })
      .check()
    await saveAndContinue(page).click()

    await expectDocumentsOpen(page)
  })

  test('opens the transporter type question with its two options', async ({
    page
  }) => {
    await openTransporterType(page)

    await expectCaptionAboveHeading(page, {
      captionText: captionCopy.sections.newTransporter,
      headingName: copy.transporterAdd.title
    })
    await expect(
      page.getByRole('radio', {
        name: copy.transporterAdd.options.Commercial.text
      })
    ).toBeVisible()
    await expect(
      page.getByRole('radio', {
        name: copy.transporterAdd.options.Private.text
      })
    ).toBeVisible()
  })

  test('adds a commercial transporter and lists it with the added banner', async ({
    page
  }) => {
    await addTransporterOfType(
      page,
      copy.transporterAdd.options.Commercial.text,
      { title: copy.commercialTransporterDetails.title },
      fillCommercialTransporter
    )

    await expect(
      page.getByRole('radio', {
        name: validCommercialTransporter.nameOrOrganisationName,
        exact: false
      })
    ).toBeVisible()
    await expect(
      page.getByText(copy.transporters.addedBanner.title)
    ).toBeVisible()
  })

  test('adds a private transporter and lists it with the added banner', async ({
    page
  }) => {
    await addTransporterOfType(
      page,
      copy.transporterAdd.options.Private.text,
      { title: copy.privateTransporterDetails.title },
      fillPrivateTransporter
    )

    await expect(
      page.getByRole('radio', {
        name: validPrivateTransporter.nameOrOrganisationName,
        exact: false
      })
    ).toBeVisible()
    await expect(
      page.getByText(copy.transporters.addedBanner.title)
    ).toBeVisible()
  })

  test('lists Private first with no hint and Commercial second with the Northern Ireland hint, neither chosen, followed by Continue alone', async ({
    page
  }) => {
    await openTransporterType(page)

    const options = transporterTypeOptions(page)
    await expect(options).toHaveCount(2)
    await expect(options.nth(0)).toHaveValue(PRIVATE)
    await expect(options.nth(1)).toHaveValue(COMMERCIAL)
    await expect(options.nth(0)).not.toBeChecked()
    await expect(options.nth(1)).not.toBeChecked()
    await expect(
      page.getByRole('radio', {
        name: copy.transporterAdd.options.Private.text,
        exact: true
      })
    ).toHaveAccessibleDescription('')
    await expect(
      page.getByRole('radio', {
        name: copy.transporterAdd.options.Commercial.text,
        exact: true
      })
    ).toHaveAccessibleDescription(copy.transporterAdd.options.Commercial.hint)

    const form = journeyFormOf(page)
    await expect(form.getByRole('button')).toHaveText([
      copy.transporterAdd.continueButton
    ])
    expect(
      (await continueTransporterType(page).boundingBox()).y
    ).toBeGreaterThan((await options.nth(1).boundingBox()).y)
  })

  test('heads the type question "Choose a transporter type" and warns the trader to check the list for duplicates', async ({
    page
  }) => {
    await openTransporterType(page)

    const heading = page.getByRole('heading', {
      level: 1,
      name: copy.transporterAdd.title,
      exact: true
    })
    const warning = page.getByText(copy.transporterAdd.warning)
    await expect(heading).toBeVisible()
    await expect(warning).toBeVisible()
    expect((await warning.boundingBox()).y).toBeGreaterThan(
      (await heading.boundingBox()).y
    )
  })

  test('continuing with nothing chosen stays on the type question with the message in the summary and inline above the radios, and the summary link focuses the first option', async ({
    page
  }) => {
    await openTransporterType(page)
    await continueTransporterType(page).click()

    await expect(
      page.getByRole('heading', { level: 1, name: copy.transporterAdd.title })
    ).toBeVisible()
    await expectRefusedWithTypeRequired(page)
  })

  test('submitting a type the page does not offer stays on the type question with the message in the summary and inline above the radios, and the summary link focuses the first option', async ({
    page
  }) => {
    await openTransporterType(page)
    await page
      .getByRole('radio', { name: copy.transporterAdd.options.Commercial.text })
      .evaluate((radio) => {
        radio.value = 'Municipal'
        radio.checked = true
      })
    await continueTransporterType(page).click()

    await expect(
      page.getByRole('heading', { level: 1, name: copy.transporterAdd.title })
    ).toBeVisible()
    await expectRefusedWithTypeRequired(page)
  })

  test('the type question goes back to the transporter list opened from the notification view, whose own Back link is unchanged', async ({
    page
  }) => {
    await openTransporters(page)
    const listUrl = new URL(page.url())
    listUrl.search = `?from=${CYA_SLUG}`
    await page.goto(listUrl.toString())
    await expectTransportersOpen(page)
    const listBackHref = await backLink(page).getAttribute('href')
    await page.getByRole('button', { name: copy.transporters.add }).click()

    await backLink(page).click()

    await expectTransportersOpen(page)
    await expect(page).toHaveURL(new RegExp(`\\?from=${CYA_SLUG}$`))
    await expect(backLink(page)).toHaveAttribute('href', listBackHref)
  })
})
