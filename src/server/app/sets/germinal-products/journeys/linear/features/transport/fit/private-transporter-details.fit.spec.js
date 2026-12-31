import { expect, test } from '@playwright/test'
import {
  addTransporterOfTypeFromList,
  openTransporterFormOfTypeOnNewNotification,
  backLink,
  errorSummary,
  errorSummaryLinks,
  expectDocumentsOpen,
  expectPageEndsWithPrimaryAndCancel,
  expectTransportersOpen,
  followErrorLinkToField,
  journeyIdFromPage,
  notificationUrl,
  openOverview,
  openTransporters,
  saveAndContinue,
  signIn,
  signInWithOwnTransporterStore,
  fillPrivateTransporter,
  validPrivateTransporter
} from '../../../../../fit/journey.js'
import { countriesOriginEntries } from '../../../../../../../services/_capture/fixtures.js'
import { compareLabels } from '../../../../../../../services/countries/country-labels.js'
import { UNITED_KINGDOM } from '../../../../../../../services/countries/index.js'
import {
  COMMERCIAL,
  PRIVATE
} from '../../../../../../../services/transporters/index.js'
import { copy as sharedCopy } from '../../../../../../../shared/copy.en.js'
import { copy } from '../copy/copy.en.js'
import {
  addressOverLengthValidations,
  cancelToDashboardExpectingNoError,
  contactOverLengthValidations,
  phoneCharacterValidations,
  expectFormShows,
  testEachFieldRefused,
  transporterRadio
} from './test-support.js'

const form = copy.privateTransporterDetails
const PRIVATE_SLUG = 'transporters/add/private'
const NAME_INPUT = '#nameOrOrganisationName'

const REQUIRED_FIELD_ERRORS = [
  ['nameOrOrganisationName', 'nameRequired'],
  ['addressLine1', 'addressLine1Required'],
  ['townOrCity', 'townOrCityRequired'],
  ['postcode', 'postcodeRequired'],
  ['email', 'emailRequired'],
  ['phone', 'phoneRequired']
]

const OVER_LENGTH_VALIDATIONS = [
  ...addressOverLengthValidations,
  ...contactOverLengthValidations,
  ...phoneCharacterValidations
]

const openPrivateForm = (page, reference) =>
  page.goto(notificationUrl(reference, PRIVATE_SLUG))

const savePrivateTransporter = async (page, transporter) => {
  await openTransporterFormOfTypeOnNewNotification(page, PRIVATE)
  await fillPrivateTransporter(page, transporter)
  await saveAndContinue(page).click()
  await expectTransportersOpen(page)
  return journeyIdFromPage(page)
}

const expectTransporterTypeQuestionOpen = (page) =>
  expect(
    page.getByRole('heading', { level: 1, name: copy.transporterAdd.title })
  ).toBeVisible()

test.describe('germinal private transporter details', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('opens on the name or organisation name field directly under its heading, labels its fields in the page order with two optional, and hints the phone number', async ({
    page
  }) => {
    await openTransporterFormOfTypeOnNewNotification(page, PRIVATE)

    await expect(
      page.getByRole('heading', { level: 1, name: form.title })
    ).toBeVisible()
    await expect(
      page.locator('h1 + form :is(input:not([type="hidden"]), select)').first()
    ).toHaveAttribute('id', 'nameOrOrganisationName')
    await expect(page.locator('form .govuk-label')).toHaveText([
      'Name or organisation name',
      'Address line 1',
      'Address line 2 (optional)',
      'Town or city',
      'County (optional)',
      'Postcode or Zip code',
      'Country',
      'Email address',
      'Phone number'
    ])
    await expect(
      page.getByLabel(form.fields.phone)
    ).toHaveAccessibleDescription(
      'For international numbers include the country code'
    )
  })

  test('heads the contact details "Enter contact details" between the country and the email address', async ({
    page
  }) => {
    await openTransporterFormOfTypeOnNewNotification(page, PRIVATE)

    await expect(
      page.getByRole('heading', { level: 2, name: 'Enter contact details' })
    ).toBeVisible()
    await expect(
      page.locator(
        'form .govuk-form-group:has(#country) + h2 + .govuk-form-group:has(#email) + .govuk-form-group:has(#phone)'
      )
    ).toHaveCount(1)
  })

  test('opens the country select on the United Kingdom, offering every country name in alphabetical order', async ({
    page
  }) => {
    const offeredCountries = [
      UNITED_KINGDOM,
      ...countriesOriginEntries().map(({ name }) => name)
    ].sort(compareLabels)
    await openTransporterFormOfTypeOnNewNotification(page, PRIVATE)

    await expect(page.locator('#country option')).toHaveText(offeredCountries)
    await expect(page.locator('#country')).toHaveValue(UNITED_KINGDOM)
  })

  test('ends with exactly Save and continue and Cancel and return to dashboard, offering no overview return', async ({
    page
  }) => {
    await openTransporterFormOfTypeOnNewNotification(page, PRIVATE)

    await expectPageEndsWithPrimaryAndCancel(
      page,
      form.cancelAndReturnToDashboard
    )
  })

  test('the back link opens the transporter type question', async ({
    page
  }) => {
    await openTransporterFormOfTypeOnNewNotification(page, PRIVATE)
    await backLink(page).click()

    await expectTransporterTypeQuestionOpen(page)
  })

  test('refuses a wholly blank form, keeping the trader on it and naming every required field in order', async ({
    page
  }) => {
    await openTransporterFormOfTypeOnNewNotification(page, PRIVATE)
    await saveAndContinue(page).click()

    await expect(
      page.getByRole('heading', { level: 1, name: form.title })
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { name: sharedCopy.errorSummary.title })
    ).toBeVisible()
    await expect(errorSummaryLinks(page)).toHaveText([
      'Enter a name or organisation name',
      'Enter address line 1',
      'Enter a town or city',
      'Enter a postcode or Zip code',
      'Enter an email address',
      'Enter a phone number'
    ])
  })

  test('opening the form before a transporter type is chosen lands on the transporter type question', async ({
    page
  }) => {
    await openTransporters(page)
    await openPrivateForm(page, journeyIdFromPage(page))

    await expectTransporterTypeQuestionOpen(page)
  })

  test('opening the form with the commercial type chosen lands on the transporter type question', async ({
    page
  }) => {
    await openTransporterFormOfTypeOnNewNotification(page, COMMERCIAL)
    await openPrivateForm(page, journeyIdFromPage(page))

    await expectTransporterTypeQuestionOpen(page)
  })
})

test.describe('germinal private transporter details saved', () => {
  test.beforeEach(async ({ page }) => {
    await signInWithOwnTransporterStore(page)
  })

  test('saving lands on the transporter list with the new transporter checked, and saving the list moves on to Upload documents keeping the saved name, country and email address', async ({
    page
  }) => {
    const reference = await savePrivateTransporter(
      page,
      validPrivateTransporter
    )

    await expect(transporterRadio(page, validPrivateTransporter)).toBeChecked()
    await expect(
      page.getByText(copy.transporters.addedBanner.title)
    ).toBeVisible()

    await saveAndContinue(page).click()
    await expectDocumentsOpen(page)

    await openPrivateForm(page, reference)
    await expect(page.locator(NAME_INPUT)).toHaveValue(
      validPrivateTransporter.nameOrOrganisationName
    )
    await expect(page.locator('#country')).toHaveValue(
      validPrivateTransporter.country
    )
    await expect(page.locator('#email')).toHaveValue(
      validPrivateTransporter.email
    )
  })

  test('returning through Add a transporter and Private shows every saved detail in the form', async ({
    page
  }) => {
    await savePrivateTransporter(page, validPrivateTransporter)
    await addTransporterOfTypeFromList(page, PRIVATE)

    await expectFormShows(page, validPrivateTransporter)
  })

  test('cancelling returns to the dashboard with no error, adds no transporter and leaves the chosen one checked', async ({
    page
  }) => {
    const reference = await savePrivateTransporter(
      page,
      validPrivateTransporter
    )
    const typedName = 'Some typed transporter name'
    await openPrivateForm(page, reference)
    await page.locator(NAME_INPUT).fill(typedName)
    await cancelToDashboardExpectingNoError(
      page,
      form.cancelAndReturnToDashboard
    )

    await page.goto(notificationUrl(reference, 'transporters'))
    await expect(transporterRadio(page, validPrivateTransporter)).toBeChecked()
    await expect(page.getByRole('radio', { name: typedName })).toHaveCount(0)
  })

  test('a refused save shows what was entered, not the saved answer, when the trader leaves and opens the form again', async ({
    page
  }) => {
    const refusedTransporter = {
      ...validPrivateTransporter,
      addressLine1: '',
      nameOrOrganisationName: 'Marie Leclerc'
    }
    const reference = await savePrivateTransporter(
      page,
      validPrivateTransporter
    )
    await addTransporterOfTypeFromList(page, PRIVATE)
    await fillPrivateTransporter(page, refusedTransporter)
    await saveAndContinue(page).click()
    await expect(errorSummary(page)).toBeVisible()

    await openOverview(page)
    await openPrivateForm(page, reference)

    await expect(page.locator(NAME_INPUT)).toHaveValue(
      refusedTransporter.nameOrOrganisationName
    )
    await expect(page.locator('#addressLine1')).toHaveValue('')
  })
})

test.describe('germinal private transporter details refused', () => {
  testEachFieldRefused({
    type: PRIVATE,
    fill: fillPrivateTransporter,
    transporter: validPrivateTransporter,
    errors: form.errors,
    requiredFieldErrors: REQUIRED_FIELD_ERRORS,
    overLengthValidations: OVER_LENGTH_VALIDATIONS
  })

  test('a country not in the list is refused with "Select a country from the list", reopening the select on the United Kingdom and keeping every other field', async ({
    page
  }) => {
    const notOfferedCountry = 'Atlantis'
    await openTransporterFormOfTypeOnNewNotification(page, PRIVATE)
    await fillPrivateTransporter(page)
    await page.locator('#country').evaluate((select, value) => {
      select.add(new Option(value, value))
      select.value = value
    }, notOfferedCountry)
    await saveAndContinue(page).click()

    await followErrorLinkToField(
      page,
      'Select a country from the list',
      'country'
    )
    await expect(errorSummaryLinks(page)).toHaveText([
      'Select a country from the list'
    ])
    await expectFormShows(page, {
      ...validPrivateTransporter,
      country: UNITED_KINGDOM
    })
  })
})
