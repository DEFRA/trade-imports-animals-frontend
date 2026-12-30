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
  journeyIdFromPage,
  notificationUrl,
  openOverview,
  saveAndContinue,
  signIn,
  signInWithOwnTransporterStore,
  fillCommercialTransporter,
  validCommercialTransporter
} from '../../../../../fit/journey.js'
import { COMMERCIAL } from '../../../../../../../services/transporters/index.js'
import { copy as sharedCopy } from '../../../../../../../shared/copy.en.js'
import { copy } from '../copy/copy.en.js'
import {
  addressOverLengthValidations,
  cancelToDashboardExpectingNoError,
  contactOverLengthValidations,
  phoneCharacterValidations,
  testEachFieldRefused,
  transporterRadio
} from './test-support.js'

const form = copy.commercialTransporterDetails
const guidance = copy.transporters.guidance
const COMMERCIAL_SLUG = 'transporters/add/commercial'
const NORTHERN_IRELAND = 'Northern Ireland'
const approvalNumberInput = '#approvalNumber'
const SOME_TYPED_APPROVAL_NUMBER = 'Some typed approval number'

const MAX_APPROVAL_NUMBER_LENGTH = 255

const REQUIRED_FIELD_ERRORS = [
  ['approvalNumber', 'approvalNumberRequired'],
  ['nameOrOrganisationName', 'nameRequired'],
  ['addressLine1', 'addressLine1Required'],
  ['townOrCity', 'townOrCityRequired'],
  ['postcode', 'postcodeRequired'],
  ['email', 'emailRequired'],
  ['phone', 'phoneRequired']
]

const OVER_LENGTH_VALIDATIONS = [
  [
    'authorisation number over 255 characters',
    'approvalNumber',
    'A'.repeat(MAX_APPROVAL_NUMBER_LENGTH + 1),
    'approvalNumberMaxLength'
  ],
  ...addressOverLengthValidations,
  ...contactOverLengthValidations,
  ...phoneCharacterValidations
]

const openCommercialForm = (page, reference) =>
  page.goto(notificationUrl(reference, COMMERCIAL_SLUG))

const saveCommercialTransporter = async (page, transporter) => {
  await openTransporterFormOfTypeOnNewNotification(page, COMMERCIAL)
  await fillCommercialTransporter(page, transporter)
  await saveAndContinue(page).click()
  await expectTransportersOpen(page)
  return journeyIdFromPage(page)
}

test.describe('germinal commercial transporter details', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('is headed "Add a commercial transporter" and labels its fields in the page order, with the phone hint', async ({
    page
  }) => {
    await openTransporterFormOfTypeOnNewNotification(page, COMMERCIAL)

    await expect(
      page.getByRole('heading', { level: 1, name: form.title })
    ).toBeVisible()
    await expect(page.locator('form .govuk-label')).toHaveText([
      form.fields.approvalNumber,
      form.fields.nameOrOrganisationName,
      form.fields.addressLine1,
      form.fields.addressLine2,
      form.fields.townOrCity,
      form.fields.county,
      form.fields.postcode,
      form.fields.country,
      form.fields.email,
      form.fields.phone
    ])
    await expect(
      page.getByLabel(form.fields.phone)
    ).toHaveAccessibleDescription(form.phoneHint)
  })

  test('shows the country as Northern Ireland in a control the trader cannot change', async ({
    page
  }) => {
    await openTransporterFormOfTypeOnNewNotification(page, COMMERCIAL)

    const country = page.locator('#country')
    await expect(country).toBeDisabled()
    await expect(country).toHaveValue(NORTHERN_IRELAND)
    await expect(country.locator('option')).toHaveText([NORTHERN_IRELAND])
  })

  test('carries the authorisation guidance in a banner titled "Important" that opens with its own heading', async ({
    page
  }) => {
    await openTransporterFormOfTypeOnNewNotification(page, COMMERCIAL)

    const banner = page.getByRole('region', { name: form.guidanceBannerTitle })
    await expect(banner.getByRole('heading')).toHaveText([
      form.guidanceBannerTitle,
      form.guidanceTitle
    ])
    await expect(banner).toContainText(guidance.authorisationLead)
    for (const condition of guidance.authorisationConditions) {
      await expect(banner).toContainText(condition)
    }
    await expect(banner).toContainText(guidance.daeraValid)
    await expect(banner).toContainText(guidance.euNotValid)
    const link = banner.getByRole('link', { name: guidance.linkText })
    await expect(link).toHaveAttribute('href', guidance.linkHref)
    await expect(link).toHaveAttribute('target', '_blank')
  })

  test('ends with exactly Save and continue and Cancel and return to dashboard, offering no overview return', async ({
    page
  }) => {
    await openTransporterFormOfTypeOnNewNotification(page, COMMERCIAL)

    await expectPageEndsWithPrimaryAndCancel(
      page,
      form.cancelAndReturnToDashboard
    )
  })

  test('the back link opens the transporter type question', async ({
    page
  }) => {
    await openTransporterFormOfTypeOnNewNotification(page, COMMERCIAL)
    await backLink(page).click()

    await expect(
      page.getByRole('heading', { level: 1, name: copy.transporterAdd.title })
    ).toBeVisible()
  })

  test('refuses a wholly blank form, keeping the trader on it and naming every required field in order', async ({
    page
  }) => {
    await openTransporterFormOfTypeOnNewNotification(page, COMMERCIAL)
    await saveAndContinue(page).click()

    await expect(
      page.getByRole('heading', { name: sharedCopy.errorSummary.title })
    ).toBeVisible()
    await expect(errorSummaryLinks(page)).toHaveText(
      REQUIRED_FIELD_ERRORS.map(([, error]) => form.errors[error])
    )
    await expect(
      page.getByRole('heading', { level: 1, name: form.title })
    ).toBeVisible()
  })
})

test.describe('germinal commercial transporter details saved', () => {
  test.beforeEach(async ({ page }) => {
    await signInWithOwnTransporterStore(page)
  })

  test('saving lands on the transporter list with the new transporter checked, and saving the list moves on to Upload documents keeping the saved authorisation number', async ({
    page
  }) => {
    const reference = await saveCommercialTransporter(
      page,
      validCommercialTransporter
    )

    await expect(
      transporterRadio(page, validCommercialTransporter)
    ).toBeChecked()

    await saveAndContinue(page).click()
    await expectDocumentsOpen(page)

    await openCommercialForm(page, reference)
    await expect(page.locator(approvalNumberInput)).toHaveValue(
      validCommercialTransporter.approvalNumber
    )
  })

  test('returning through Add a transporter and Commercial shows the saved name and authorisation number', async ({
    page
  }) => {
    await saveCommercialTransporter(page, validCommercialTransporter)
    await addTransporterOfTypeFromList(page, COMMERCIAL)

    await expect(page.locator('#nameOrOrganisationName')).toHaveValue(
      validCommercialTransporter.nameOrOrganisationName
    )
    await expect(page.locator(approvalNumberInput)).toHaveValue(
      validCommercialTransporter.approvalNumber
    )
  })

  test('cancelling returns to the dashboard with no error, adds no transporter and leaves the chosen one checked', async ({
    page
  }) => {
    const reference = await saveCommercialTransporter(
      page,
      validCommercialTransporter
    )
    await openCommercialForm(page, reference)
    await page.locator(approvalNumberInput).fill(SOME_TYPED_APPROVAL_NUMBER)
    await cancelToDashboardExpectingNoError(
      page,
      form.cancelAndReturnToDashboard
    )

    await page.goto(notificationUrl(reference, 'transporters'))
    await expect(
      transporterRadio(page, validCommercialTransporter)
    ).toBeChecked()
    await expect(
      page.getByRole('cell', { name: SOME_TYPED_APPROVAL_NUMBER, exact: true })
    ).toHaveCount(0)
  })

  test('a refused save shows what was entered, not the saved answer, when the trader leaves and opens the form again', async ({
    page
  }) => {
    const refusedTransporter = {
      ...validCommercialTransporter,
      approvalNumber: '',
      nameOrOrganisationName: 'Quay Road Haulage Ltd'
    }
    const reference = await saveCommercialTransporter(
      page,
      validCommercialTransporter
    )
    await addTransporterOfTypeFromList(page, COMMERCIAL)
    await fillCommercialTransporter(page, refusedTransporter)
    await saveAndContinue(page).click()
    await expect(errorSummary(page)).toBeVisible()

    await openOverview(page)
    await openCommercialForm(page, reference)

    await expect(page.locator('#nameOrOrganisationName')).toHaveValue(
      refusedTransporter.nameOrOrganisationName
    )
    await expect(page.locator(approvalNumberInput)).toHaveValue('')
  })
})

test.describe('germinal commercial transporter details refused', () => {
  testEachFieldRefused({
    type: COMMERCIAL,
    fill: fillCommercialTransporter,
    transporter: validCommercialTransporter,
    errors: form.errors,
    requiredFieldErrors: REQUIRED_FIELD_ERRORS,
    overLengthValidations: OVER_LENGTH_VALIDATIONS
  })
})
