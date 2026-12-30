import { expect, test } from '@playwright/test'
import {
  BASE,
  answerTransporterType,
  cancelAndReturnToDashboard,
  errorSummary,
  errorSummaryLinks,
  followErrorLinkToField,
  expectCaptionAboveHeading,
  expectNoHorizontalOverflow,
  expectNoSeriousOrCriticalViolations,
  expectPageEndsWithPrimaryAndCancel,
  expectSelectedTransporter,
  expectSelectedTransporterUnderAddedBanner,
  changeSelectedTransporter,
  selectedTransporterInset,
  journeyUrl,
  saveAndContinue,
  saveAndReturnToHub,
  signIn,
  signInWithOwnTransporterStore,
  backLink,
  fillCommercialTransporter,
  validCommercialTransporter
} from '../../../../../fit/journey.js'
import { COMMERCIAL } from '../../../../../../../services/transporters/index.js'
import { copy as sharedCopy } from '../../../../../../../shared/copy.en.js'
import { copy as sectionCaptionsCopy } from '../../../flow/section-captions/copy/copy.en.js'
import { copy } from '../copy/copy.en.js'
import {
  addressOverLengthValidations,
  contactOverLengthValidations,
  phoneCharacterValidations
} from './test-support.js'

const form = copy.commercialTransporterDetails
const COMMERCIAL_SLUG = 'transporters/add/commercial'
const NORTHERN_IRELAND = 'Northern Ireland'
const approvalNumberInput = '#approvalNumber'
const SOME_TYPED_APPROVAL_NUMBER = 'Some typed approval number'

const requiredValidations = [
  [
    'transporter authorisation number',
    'approvalNumber',
    'approvalNumberRequired'
  ],
  ['name or organisation name', 'nameOrOrganisationName', 'nameRequired'],
  ['address line 1', 'addressLine1', 'addressLine1Required'],
  ['town or city', 'townOrCity', 'townOrCityRequired'],
  ['postcode or Zip code', 'postcode', 'postcodeRequired'],
  ['email address', 'email', 'emailRequired'],
  ['phone number', 'phone', 'phoneRequired']
]

const BLANK_COMMERCIAL_FORM_ERRORS = [
  'approvalNumberRequired',
  'nameRequired',
  'addressLine1Required',
  'townOrCityRequired',
  'postcodeRequired',
  'emailRequired',
  'phoneRequired'
]

const MAX_APPROVAL_NUMBER_LENGTH = 255

const formatValidations = [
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

const expectAddedFirstOnTheListAndChosen = async (page, transporter) => {
  await expectSelectedTransporterUnderAddedBanner(
    page,
    transporter.nameOrOrganisationName
  )
  await expect(selectedTransporterInset(page)).toContainText(
    copy.transporters.selected.approvalNumber(transporter.approvalNumber)
  )
  await changeSelectedTransporter(page)
  const firstRow = page
    .getByRole('row')
    .filter({ has: page.getByRole('radio') })
    .first()
  await expect(
    firstRow.getByRole('cell', {
      name: transporter.approvalNumber,
      exact: true
    })
  ).toBeVisible()
  await expect(firstRow.getByRole('radio')).toBeChecked()
}

const saveListAndExpectFormReopenedWith = async (page, transporter) => {
  await saveAndReturnToHub(page).click()
  await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()

  await page.goto(journeyUrl(page, COMMERCIAL_SLUG))
  for (const [field, value] of Object.entries(transporter)) {
    await expect(page.locator(`#${field}`)).toHaveValue(value)
  }
  await expect(page.locator('#country')).toHaveValue(NORTHERN_IRELAND)
}

test.describe('adding a commercial transporter that is not on the list', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('the commercial branch of the add route opens the form, under the new-transporter caption, and titles the browser tab to match', async ({
    page
  }) => {
    await answerTransporterType(page, COMMERCIAL)

    await expect(page).toHaveURL(
      /\/transporters\/add\/commercial\?from=overview$/
    )
    await expectCaptionAboveHeading(page, {
      captionText: sectionCaptionsCopy.sections.newTransporter,
      headingName: form.title
    })
    await expect(page).toHaveTitle(
      `${form.title} - ${sharedCopy.layout.serviceName} - ${sharedCopy.layout.govukSuffix}`
    )
  })

  test('opens with the transporter-authorisation guidance the list states, in a banner titled "Important" headed by the guidance at level 2', async ({
    page
  }) => {
    await answerTransporterType(page, COMMERCIAL)

    const banner = page.getByRole('region', { name: form.guidanceBannerTitle })
    await expect(
      banner.getByRole('heading', { level: 2, name: form.guidanceBannerTitle })
    ).toBeVisible()
    await expect(
      banner.getByRole('heading', { level: 2, name: form.guidanceTitle })
    ).toBeVisible()
    await expect(banner.getByRole('heading')).toHaveText([
      form.guidanceBannerTitle,
      form.guidanceTitle
    ])
    await expect(banner).toContainText(
      copy.transporters.guidance.authorisationLead
    )
    for (const condition of copy.transporters.guidance
      .authorisationConditions) {
      await expect(banner).toContainText(condition)
    }
    await expect(banner).toContainText(copy.transporters.guidance.daeraValid)
    await expect(banner).toContainText(copy.transporters.guidance.euNotValid)
    await expect(
      banner.getByRole('link', { name: copy.transporters.guidance.linkText })
    ).toHaveAttribute('href', copy.transporters.guidance.linkHref)
  })

  test('asks for the authorisation number, the name, the address and the contact details', async ({
    page
  }) => {
    await answerTransporterType(page, COMMERCIAL)

    for (const label of Object.values(form.fields)) {
      await expect(page.getByLabel(label)).toBeVisible()
    }
    await expect(
      page.getByRole('heading', { name: form.contactHeading })
    ).toBeVisible()
    await expect(
      page.getByLabel(form.fields.phone)
    ).toHaveAccessibleDescription(form.phoneHint)
  })

  test('fixes the country to Northern Ireland and does not let the trader change it', async ({
    page
  }) => {
    await answerTransporterType(page, COMMERCIAL)

    const country = page.locator('#country')
    await expect(country).toBeDisabled()
    await expect(country).toHaveValue(NORTHERN_IRELAND)
    await expect(country.locator('option')).toHaveCount(1)
    await expect(
      page.locator('input[type="hidden"][name="country"]')
    ).toHaveValue(NORTHERN_IRELAND)
  })

  test('the form goes back to the type question', async ({ page }) => {
    await answerTransporterType(page, COMMERCIAL)
    await backLink(page).click()

    await expect(
      page.getByRole('heading', { name: copy.transporterAdd.title })
    ).toBeVisible()
  })

  test('ends with exactly the primary and the cancel, offering no overview return control', async ({
    page
  }) => {
    await answerTransporterType(page, COMMERCIAL)

    await expectPageEndsWithPrimaryAndCancel(
      page,
      copy.commercialTransporterDetails.cancelAndReturnToDashboard
    )
  })

  test('saves a hand-entered commercial transporter, lands on its summary under the named banner, shows it first and checked after Change, and persists every value', async ({
    page
  }) => {
    await signInWithOwnTransporterStore(page)
    await answerTransporterType(page, COMMERCIAL)
    await fillCommercialTransporter(page)
    await saveAndContinue(page).click()

    await expectAddedFirstOnTheListAndChosen(page, validCommercialTransporter)
    await saveListAndExpectFormReopenedWith(page, validCommercialTransporter)
  })

  test('saves a 255-character authorisation number, shows it whole in the first row of the transporter list with no sideways scrolling and keeps it whole on the reopened form', async ({
    page
  }) => {
    const longestApprovalNumberTransporter = {
      ...validCommercialTransporter,
      approvalNumber: 'A'.repeat(MAX_APPROVAL_NUMBER_LENGTH)
    }
    await signInWithOwnTransporterStore(page)
    await answerTransporterType(page, COMMERCIAL)
    await fillCommercialTransporter(page, longestApprovalNumberTransporter)
    await saveAndContinue(page).click()

    await expectAddedFirstOnTheListAndChosen(
      page,
      longestApprovalNumberTransporter
    )
    await expectNoHorizontalOverflow(page.locator('html'), 'Transporter list')
    await saveListAndExpectFormReopenedWith(
      page,
      longestApprovalNumberTransporter
    )
  })

  test('cancelling leaves the commercial transporter already chosen still checked after Change, adds no row and returns to the dashboard with no error', async ({
    page
  }) => {
    await signInWithOwnTransporterStore(page)
    await answerTransporterType(page, COMMERCIAL)
    await fillCommercialTransporter(page)
    await saveAndContinue(page).click()
    await saveAndReturnToHub(page).click()
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()

    const transporterListUrl = journeyUrl(page, 'transporters')
    await page.goto(journeyUrl(page, COMMERCIAL_SLUG))
    await page.locator(approvalNumberInput).fill(SOME_TYPED_APPROVAL_NUMBER)
    await cancelAndReturnToDashboard(
      page,
      copy.commercialTransporterDetails.cancelAndReturnToDashboard
    ).click()

    await expect(page).toHaveURL(BASE)
    await expect(errorSummary(page)).toHaveCount(0)

    await page.goto(transporterListUrl)
    await expectSelectedTransporter(
      page,
      validCommercialTransporter.nameOrOrganisationName
    )
    await changeSelectedTransporter(page)
    await expect(
      page.getByRole('radio', {
        name: validCommercialTransporter.nameOrOrganisationName
      })
    ).toBeChecked()
    await expect(
      page.getByRole('cell', {
        name: SOME_TYPED_APPROVAL_NUMBER,
        exact: true
      })
    ).toHaveCount(0)
  })

  test('a transporter the trader added is shown in the summary, and saving the page again leaves it alone', async ({
    page
  }) => {
    await signInWithOwnTransporterStore(page)
    const addedTransporter = {
      ...validCommercialTransporter,
      nameOrOrganisationName: 'Quay Road Haulage Ltd'
    }
    await answerTransporterType(page, COMMERCIAL)
    await fillCommercialTransporter(page, addedTransporter)
    await saveAndContinue(page).click()

    await expectSelectedTransporter(
      page,
      addedTransporter.nameOrOrganisationName
    )
    await saveAndReturnToHub(page).click()
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()

    await page.goto(journeyUrl(page, COMMERCIAL_SLUG))
    await expect(page.locator(approvalNumberInput)).toHaveValue(
      addedTransporter.approvalNumber
    )
  })

  test('saving a wholly blank commercial transporter form keeps the trader on it, naming every required field in order', async ({
    page
  }) => {
    await answerTransporterType(page, COMMERCIAL)
    await saveAndContinue(page).click()

    await expect(
      page.getByRole('heading', { name: sharedCopy.errorSummary.title })
    ).toBeVisible()
    await expect(errorSummaryLinks(page)).toHaveText(
      BLANK_COMMERCIAL_FORM_ERRORS.map((error) => form.errors[error])
    )
  })
})

test.describe('commercial transporter required validations', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  for (const [name, field, error] of requiredValidations) {
    test(`commercial transporter validation: empty ${name} links to and focuses the preserved field`, async ({
      page
    }) => {
      await answerTransporterType(page, COMMERCIAL)
      await fillCommercialTransporter(page)
      await page.locator(`#${field}`).fill('')
      await saveAndContinue(page).click()

      await followErrorLinkToField(page, form.errors[error], field)
      await expect(page.locator(`#${field}`)).toHaveValue('')
      await expect(page.locator(approvalNumberInput)).toHaveValue(
        field === 'approvalNumber'
          ? ''
          : validCommercialTransporter.approvalNumber
      )
    })
  }
})

test.describe('commercial transporter format validations', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  for (const [name, field, invalid, error] of formatValidations) {
    test(`commercial transporter validation: ${name} links to and focuses the preserved value`, async ({
      page
    }) => {
      await answerTransporterType(page, COMMERCIAL)
      await fillCommercialTransporter(page, {
        ...validCommercialTransporter,
        [field]: invalid
      })
      await saveAndContinue(page).click()

      await followErrorLinkToField(page, form.errors[error], field)
      await expect(page.locator(`#${field}`)).toHaveValue(invalid)
      await expect(page.locator(approvalNumberInput)).toHaveValue(
        field === 'approvalNumber'
          ? invalid
          : validCommercialTransporter.approvalNumber
      )
    })
  }
})

test.describe('commercial transporter form accessibility', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('the form has no serious or critical axe violations', async ({
    page
  }) => {
    await answerTransporterType(page, COMMERCIAL)

    await expectNoSeriousOrCriticalViolations(page, form.title)
  })

  test('the form in its error state has no serious or critical axe violations', async ({
    page
  }) => {
    await answerTransporterType(page, COMMERCIAL)
    await fillCommercialTransporter(page)
    await page.locator(approvalNumberInput).fill('')
    await saveAndContinue(page).click()

    await expect(errorSummary(page)).toBeVisible()
    await expectNoSeriousOrCriticalViolations(page, `${form.title} in error`)
  })
})
