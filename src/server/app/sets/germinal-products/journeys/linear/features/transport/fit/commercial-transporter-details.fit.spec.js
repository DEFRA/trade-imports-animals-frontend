import { expect, test } from '@playwright/test'
import {
  addTransporterOfTypeFromList,
  answerTransporterType,
  backLink,
  cancelAndReturnToDashboard,
  errorSummary,
  errorSummaryLinks,
  expectDocumentsOpen,
  expectNotificationListOpen,
  expectPageEndsWithPrimaryAndCancel,
  expectTransportersOpen,
  followErrorLinkToField,
  journeyIdFromPage,
  notificationUrl,
  openOverview,
  saveAndContinue,
  signIn,
  signInWithOwnTransporterStore
} from '../../../../../../../../../../fit/germinal-products-journey.js'
import {
  fillCommercialTransporter,
  validCommercialTransporter
} from '../../../../../../../../../../fit/transporter-forms.js'
import { COMMERCIAL } from '../../../../../../../services/transporters/index.js'
import { copy as sharedCopy } from '../../../../../../../shared/copy.en.js'
import { copy } from '../copy/copy.en.js'

const form = copy.commercialTransporterDetails
const guidance = copy.transporters.guidance
const COMMERCIAL_SLUG = 'transporters/add/commercial'
const NORTHERN_IRELAND = 'Northern Ireland'
const approvalNumberInput = '#approvalNumber'
const SOME_TYPED_APPROVAL_NUMBER = 'Some typed approval number'

const MAX_APPROVAL_NUMBER_LENGTH = 50
const MAX_NAME_OR_ADDRESS_LINE_LENGTH = 255
const MAX_TOWN_OR_COUNTY_LENGTH = 100
const MAX_POSTCODE_LENGTH = 12
const MAX_EMAIL_LENGTH = 254
const MAX_PHONE_LENGTH = 20
const EXAMPLE_EMAIL_DOMAIN = '@example.com'

const REQUIRED_FIELD_ERRORS = [
  ['approvalNumber', 'approvalNumberRequired'],
  ['nameOrOrganisationName', 'nameRequired'],
  ['addressLine1', 'addressLine1Required'],
  ['townOrCity', 'townOrCityRequired'],
  ['postcode', 'postcodeRequired'],
  ['email', 'emailRequired'],
  ['phone', 'telephoneRequired']
]

const OVER_LENGTH_VALUES = [
  [
    'approvalNumber',
    'A'.repeat(MAX_APPROVAL_NUMBER_LENGTH + 1),
    'approvalNumberMaxLength'
  ],
  [
    'nameOrOrganisationName',
    'N'.repeat(MAX_NAME_OR_ADDRESS_LINE_LENGTH + 1),
    'nameMaxLength'
  ],
  [
    'addressLine1',
    'A'.repeat(MAX_NAME_OR_ADDRESS_LINE_LENGTH + 1),
    'addressLine1MaxLength'
  ],
  [
    'addressLine2',
    'B'.repeat(MAX_NAME_OR_ADDRESS_LINE_LENGTH + 1),
    'addressLine2MaxLength'
  ],
  [
    'townOrCity',
    'T'.repeat(MAX_TOWN_OR_COUNTY_LENGTH + 1),
    'townOrCityMaxLength'
  ],
  ['county', 'C'.repeat(MAX_TOWN_OR_COUNTY_LENGTH + 1), 'countyMaxLength'],
  ['postcode', 'P'.repeat(MAX_POSTCODE_LENGTH + 1), 'postcodeMaxLength'],
  [
    'email',
    `${'e'.repeat(MAX_EMAIL_LENGTH + 1 - EXAMPLE_EMAIL_DOMAIN.length)}${EXAMPLE_EMAIL_DOMAIN}`,
    'emailMaxLength'
  ],
  ['phone', '1'.repeat(MAX_PHONE_LENGTH + 1), 'telephoneMaxLength']
]

const openCommercialForm = (page, reference) =>
  page.goto(notificationUrl(reference, COMMERCIAL_SLUG))

const saveCommercialTransporter = async (page, transporter) => {
  await answerTransporterType(page, COMMERCIAL)
  await fillCommercialTransporter(page, transporter)
  await saveAndContinue(page).click()
  await expectTransportersOpen(page)
  return journeyIdFromPage(page)
}

const transporterRadio = (page, transporter) =>
  page.getByRole('radio', { name: transporter.nameOrOrganisationName })

test.describe('germinal commercial transporter details', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('is headed "Add a commercial transporter" and labels its fields in the page order, with the phone hint', async ({
    page
  }) => {
    await answerTransporterType(page, COMMERCIAL)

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
    ).toHaveAccessibleDescription(form.telephoneHint)
  })

  test('shows the country as Northern Ireland in a control the trader cannot change', async ({
    page
  }) => {
    await answerTransporterType(page, COMMERCIAL)

    const country = page.locator('#country')
    await expect(country).toBeDisabled()
    await expect(country).toHaveValue(NORTHERN_IRELAND)
    await expect(country.locator('option')).toHaveText([NORTHERN_IRELAND])
  })

  test('carries the authorisation guidance in a banner titled "Important" that opens with its own heading', async ({
    page
  }) => {
    await answerTransporterType(page, COMMERCIAL)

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
    await answerTransporterType(page, COMMERCIAL)

    await expectPageEndsWithPrimaryAndCancel(
      page,
      form.cancelAndReturnToDashboard
    )
  })

  test('the back link opens the transporter type question', async ({
    page
  }) => {
    await answerTransporterType(page, COMMERCIAL)
    await backLink(page).click()

    await expect(
      page.getByRole('heading', { level: 1, name: copy.transporterAdd.title })
    ).toBeVisible()
  })

  test('refuses a wholly blank form, keeping the trader on it and naming every required field in order', async ({
    page
  }) => {
    await answerTransporterType(page, COMMERCIAL)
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
    await cancelAndReturnToDashboard(
      page,
      form.cancelAndReturnToDashboard
    ).click()

    await expectNotificationListOpen(page)
    await expect(errorSummary(page)).toHaveCount(0)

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
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  for (const [field, error] of REQUIRED_FIELD_ERRORS) {
    test(`a blank ${field} is refused with an error that links to and focuses it, keeping every other field`, async ({
      page
    }) => {
      await answerTransporterType(page, COMMERCIAL)
      await fillCommercialTransporter(page, {
        ...validCommercialTransporter,
        [field]: ''
      })
      await saveAndContinue(page).click()

      await followErrorLinkToField(page, form.errors[error], field)
      await expect(errorSummaryLinks(page)).toHaveText([form.errors[error]])
      for (const [otherField, value] of Object.entries(
        validCommercialTransporter
      )) {
        await expect(page.locator(`#${otherField}`)).toHaveValue(
          otherField === field ? '' : value
        )
      }
    })
  }

  for (const [field, overLength, error] of OVER_LENGTH_VALUES) {
    test(`an over-length ${field} is refused with "${form.errors[error]}", linking to and focusing it with its value kept`, async ({
      page
    }) => {
      await answerTransporterType(page, COMMERCIAL)
      await fillCommercialTransporter(page, {
        ...validCommercialTransporter,
        [field]: overLength
      })
      await saveAndContinue(page).click()

      await followErrorLinkToField(page, form.errors[error], field)
      await expect(errorSummaryLinks(page)).toHaveText([form.errors[error]])
      await expect(page.locator(`#${field}`)).toHaveValue(overLength)
    })
  }
})
