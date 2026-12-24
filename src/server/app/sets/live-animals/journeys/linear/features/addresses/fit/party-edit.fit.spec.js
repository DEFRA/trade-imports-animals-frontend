import { expect, test } from '@playwright/test'
import {
  addressesSection,
  expectCaptionAboveHeading,
  expectNoSeriousOrCriticalViolations,
  partyPickerName,
  saveAndContinue,
  signIn,
  startNotification,
  unlockSections,
  values,
  followErrorLinkToField
} from '../../../../../../../../../../fit/live-animals-journey.js'
import { copy } from '../copy/copy.en.js'
import { copy as hubCopy } from '../../hub/copy/copy.en.js'
import { copy as editCopy } from '../party-edit/copy/copy.en.js'
import { PARTIES } from '../parties.js'
import { PHONE_WITH_LETTERS } from '../../transport/fit/test-support.js'

const CONSIGNOR = PARTIES.find(({ id }) => id === 'consignor')
const CONSIGNEE = PARTIES.find(({ id }) => id === 'consignee')
const EDITED_NAME = 'Edited Consignor Ltd'

const openPartyEdit = async (page, party) => {
  await startNotification(page)
  await unlockSections(page)
  await page.getByRole('link', { name: hubCopy.rows.addresses.title }).click()
  await addressesSection(page, party.title)
    .getByRole('link', { name: party.add })
    .click()
  await page
    .getByRole('radio', { name: partyPickerName(values[party.id]) })
    .check()
  await saveAndContinue(page).click()
  await addressesSection(page, party.title)
    .getByRole('link', { name: copy.hub.editDetails })
    .click()
  await expect(
    page.getByRole('heading', { name: editCopy.title })
  ).toBeVisible()
}

test.describe('edit a copied address', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openPartyEdit(page, CONSIGNOR)
  })

  test('opens pre-filled from the copy, captioned with the role', async ({
    page
  }) => {
    await expectCaptionAboveHeading(page, {
      captionText: CONSIGNOR.title,
      headingName: editCopy.title
    })
    await expect(page.getByLabel(editCopy.fields.name)).toHaveValue(
      partyPickerName(values.consignor)
    )
    await expect(page.getByLabel(editCopy.fields.county)).toBeVisible()
  })

  test('saves the edit to this notification and returns to the hub', async ({
    page
  }) => {
    await page.getByLabel(editCopy.fields.name).fill(EDITED_NAME)
    await page.getByRole('button', { name: editCopy.save }).click()

    await expect(
      page.getByRole('heading', { name: copy.hub.title })
    ).toBeVisible()
    await expect(addressesSection(page, CONSIGNOR.title)).toContainText(
      EDITED_NAME
    )
  })

  test('shows the address-book messages for a field that breaks the rules', async ({
    page
  }) => {
    await page.getByLabel(editCopy.fields.postcode).fill('')
    await page.getByRole('button', { name: editCopy.save }).click()

    await followErrorLinkToField(
      page,
      editCopy.errors.postcode.required,
      page.getByLabel(editCopy.fields.postcode)
    )
  })

  test('refuses a phone number holding letters with the format message', async ({
    page
  }) => {
    await page.getByLabel(editCopy.fields.phone).fill(PHONE_WITH_LETTERS)
    await page.getByRole('button', { name: editCopy.save }).click()

    await followErrorLinkToField(
      page,
      editCopy.errors.phone.format,
      page.getByLabel(editCopy.fields.phone)
    )
  })

  test('cancel leaves the copy as it was', async ({ page }) => {
    await page.getByLabel(editCopy.fields.name).fill(EDITED_NAME)
    await page.getByRole('button', { name: editCopy.cancel }).click()

    await expect(
      page.getByRole('heading', { name: copy.hub.title })
    ).toBeVisible()
    await expect(addressesSection(page, CONSIGNOR.title)).toContainText(
      partyPickerName(values.consignor)
    )
  })

  test('edit page has no serious or critical axe violations', async ({
    page
  }) => {
    await expectNoSeriousOrCriticalViolations(page, 'Edit address details')
  })
})

test.describe('edit a copied consignee address', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openPartyEdit(page, CONSIGNEE)
  })

  test('offers Select a country then United Kingdom alone, with United Kingdom selected', async ({
    page
  }) => {
    const country = page.getByLabel(editCopy.fields.countryCode)

    await expect(country.locator('option')).toHaveText([
      editCopy.countrySelectText,
      'United Kingdom'
    ])
    await expect(country).toHaveValue('GB')
  })
})
