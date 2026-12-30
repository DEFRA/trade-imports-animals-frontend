import { expect, test } from '@playwright/test'
import {
  openTransporterFormOfTypeOnNewNotification,
  cancelAndReturnToDashboard,
  errorSummary,
  errorSummaryLinks,
  expectNotificationListOpen,
  followErrorLinkToField,
  saveAndContinue,
  signIn
} from '../../../../../fit/journey.js'

const MAX_NAME_OR_ADDRESS_LINE_LENGTH = 255
const MAX_TOWN_OR_COUNTY_LENGTH = 100
const MAX_POSTAL_OR_ZIP_CODE_LENGTH = 12

export const addressOverLengthValidations = [
  [
    'name or organisation name over 255 characters',
    'nameOrOrganisationName',
    'N'.repeat(MAX_NAME_OR_ADDRESS_LINE_LENGTH + 1),
    'nameMaxLength'
  ],
  [
    'address line 1 over 255 characters',
    'addressLine1',
    'A'.repeat(MAX_NAME_OR_ADDRESS_LINE_LENGTH + 1),
    'addressLine1MaxLength'
  ],
  [
    'address line 2 over 255 characters',
    'addressLine2',
    'B'.repeat(MAX_NAME_OR_ADDRESS_LINE_LENGTH + 1),
    'addressLine2MaxLength'
  ],
  [
    'town or city over 100 characters',
    'townOrCity',
    'T'.repeat(MAX_TOWN_OR_COUNTY_LENGTH + 1),
    'townOrCityMaxLength'
  ],
  [
    'county over 100 characters',
    'county',
    'C'.repeat(MAX_TOWN_OR_COUNTY_LENGTH + 1),
    'countyMaxLength'
  ],
  [
    'postcode or Zip code over 12 characters',
    'postcode',
    'P'.repeat(MAX_POSTAL_OR_ZIP_CODE_LENGTH + 1),
    'postcodeMaxLength'
  ]
]

const MAX_PHONE_LENGTH = 20
const MAX_EMAIL_LENGTH = 254
const EXAMPLE_EMAIL_DOMAIN = '@example.com'

export const contactOverLengthValidations = [
  [
    'email address over 254 characters',
    'email',
    `${'e'.repeat(MAX_EMAIL_LENGTH + 1 - EXAMPLE_EMAIL_DOMAIN.length)}${EXAMPLE_EMAIL_DOMAIN}`,
    'emailMaxLength'
  ],
  [
    'phone number over 20 characters',
    'phone',
    '1'.repeat(MAX_PHONE_LENGTH + 1),
    'phoneMaxLength'
  ]
]

export const PHONE_WITH_LETTERS = 'abcdef'

export const PHONE_WITH_EVERY_ALLOWED_SYMBOL = '+44 (0) 28 9000-0111'

export const phoneCharacterValidations = [
  ['phone number holding letters', 'phone', PHONE_WITH_LETTERS, 'phoneFormat']
]

export const transporterRadio = (page, transporter) =>
  page.getByRole('radio', { name: transporter.nameOrOrganisationName })

export const cancelToDashboardExpectingNoError = async (page, cancelText) => {
  await cancelAndReturnToDashboard(page, cancelText).click()

  await expectNotificationListOpen(page)
  await expect(errorSummary(page)).toHaveCount(0)
}

export const expectFormShows = async (page, transporter) => {
  for (const [field, value] of Object.entries(transporter)) {
    await expect(page.locator(`#${field}`)).toHaveValue(value)
  }
}

const submitTransporterOfType = async (page, { type, fill, transporter }) => {
  await openTransporterFormOfTypeOnNewNotification(page, type)
  await fill(page, transporter)
  await saveAndContinue(page).click()
}

const expectOnlyErrorLinksToField = async (page, errorText, field) => {
  await followErrorLinkToField(page, errorText, field)
  await expect(errorSummaryLinks(page)).toHaveText([errorText])
}

export const testEachFieldRefused = ({
  type,
  fill,
  transporter,
  errors,
  requiredFieldErrors,
  overLengthValidations
}) => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  for (const [field, error] of requiredFieldErrors) {
    test(`a blank ${field} is refused with an error that links to and focuses it, keeping every other field`, async ({
      page
    }) => {
      const withFieldBlank = { ...transporter, [field]: '' }
      await submitTransporterOfType(page, {
        type,
        fill,
        transporter: withFieldBlank
      })

      await expectOnlyErrorLinksToField(page, errors[error], field)
      await expectFormShows(page, withFieldBlank)
    })
  }

  for (const [, field, overLength, error] of overLengthValidations) {
    test(`an over-length ${field} is refused with "${errors[error]}", linking to and focusing it with its value kept`, async ({
      page
    }) => {
      await submitTransporterOfType(page, {
        type,
        fill,
        transporter: { ...transporter, [field]: overLength }
      })

      await expectOnlyErrorLinksToField(page, errors[error], field)
      await expect(page.locator(`#${field}`)).toHaveValue(overLength)
    })
  }
}
