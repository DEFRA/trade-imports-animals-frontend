import { expect, test } from '@playwright/test'
import {
  expectCaptionAboveHeading,
  expectNoSeriousOrCriticalViolations,
  openAddresses,
  openPartyPicker,
  searchAddresses,
  signIn,
  withinFullWidthColumn
} from '../../../../../../../../../../fit/germinal-products-journey.js'
import { recordsHoldingRole } from '../../../../../../../services/address-book/stub/test-support.js'
import { ADDRESSES_A_PAGE } from '../party-picker/view-model/pagination.js'
import { copy as pickerCopy } from '../party-picker/copy/copy.en.js'
import { PARTIES, partyOf } from '../parties.js'

const NO_MATCH_QUERY = 'no such address'

const PLACE_OF_ORIGIN = partyOf('placeOfOrigin')
const CONSIGNOR = partyOf('consignor')
const PLACE_OF_DESTINATION = partyOf('placeOfDestination')

const idsListedFor = (party) =>
  recordsHoldingRole(party.addressBookRole).map(({ id }) => id)

const resultsHeading = (page) =>
  page.getByRole('heading', { name: pickerCopy.resultsHeading, level: 2 })

const resultsSummary = (page) =>
  resultsHeading(page).locator('xpath=following-sibling::*[1][self::p]')

for (const party of PARTIES) {
  test.describe(`germinal ${party.title} picker`, () => {
    test.beforeEach(async ({ page }) => {
      await signIn(page)
      await openAddresses(page)
      await openPartyPicker(page, party)
    })

    test('is captioned Addresses above its heading', async ({ page }) => {
      await expectCaptionAboveHeading(page, {
        captionText: pickerCopy.caption,
        headingName: party.title
      })
    })

    test('offers a hinted Search field and a Search button', async ({
      page
    }) => {
      await expect(
        page.getByLabel(pickerCopy.search.label)
      ).toHaveAccessibleDescription(pickerCopy.search.hint)
      await expect(
        page.getByRole('button', {
          name: pickerCopy.search.button,
          exact: true
        })
      ).toBeVisible()
    })

    test('headed Select an address, counts its results and lists the Name, Address and Country columns', async ({
      page
    }) => {
      await expect(resultsHeading(page)).toBeVisible()
      await expect(resultsSummary(page)).toHaveText(
        pickerCopy.resultsCount(
          Math.min(ADDRESSES_A_PAGE, idsListedFor(party).length),
          idsListedFor(party).length
        )
      )
      for (const name of [
        pickerCopy.table.name,
        pickerCopy.table.address,
        pickerCopy.table.country
      ]) {
        await expect(
          page.getByRole('columnheader', { name, exact: true })
        ).toBeVisible()
      }
    })

    test('lists only the addresses the address book holds for its role', async ({
      page
    }) => {
      await expect(page.getByRole('radio')).toHaveCount(
        Math.min(ADDRESSES_A_PAGE, idsListedFor(party).length)
      )
    })

    test('holds its content in the full-width column', async ({ page }) => {
      await expect(
        withinFullWidthColumn(page.getByLabel(pickerCopy.search.label))
      ).toHaveCount(1)
    })

    test('shows the hint of the party under its heading', async ({ page }) => {
      await expect(page.getByText(party.hint, { exact: true })).toBeVisible()
    })

    test('has no serious or critical axe violations', async ({ page }) => {
      await expectNoSeriousOrCriticalViolations(
        page,
        `Germinal ${party.title} picker`
      )
    })

    test('has no serious or critical axe violations when a search matches nothing', async ({
      page
    }) => {
      await searchAddresses(page, NO_MATCH_QUERY)

      await expect(resultsSummary(page)).toHaveText(pickerCopy.noMatches)
      await expectNoSeriousOrCriticalViolations(
        page,
        `Germinal ${party.title} picker with no matches`
      )
    })
  })
}

test.describe('germinal party picker hints', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openAddresses(page)
  })

  test('words the place of origin picker hint for germinal products', async ({
    page
  }) => {
    await openPartyPicker(page, PLACE_OF_ORIGIN)

    await expect(
      page.getByText(
        'The address where the consignment begins its journey to Great Britain',
        { exact: true }
      )
    ).toBeVisible()
  })

  test('words the place of destination picker hint for germinal products', async ({
    page
  }) => {
    await openPartyPicker(page, PLACE_OF_DESTINATION)

    await expect(
      page.getByText(
        'This is where the consignment will be unloaded. If a health certificate is required, it will show this address.',
        { exact: true }
      )
    ).toBeVisible()
  })
})

test.describe('germinal party picker search and paging', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openAddresses(page)
    await openPartyPicker(page, CONSIGNOR)
  })

  test('narrows the list to the two addresses a search matches and says so', async ({
    page
  }) => {
    await searchAddresses(page, 'Denmark')

    await expect(resultsSummary(page)).toHaveText(pickerCopy.resultsCount(2, 2))
    await expect(page.getByRole('radio')).toHaveCount(2)
  })

  test('says no addresses match when a search finds nothing', async ({
    page
  }) => {
    await searchAddresses(page, NO_MATCH_QUERY)

    await expect(resultsSummary(page)).toHaveText(pickerCopy.noMatches)
  })

  test('pages through a role holding more than a page with Next then Previous', async ({
    page
  }) => {
    await page.getByRole('link', { name: pickerCopy.pagination.next }).click()

    await expect(
      page.getByRole('link', { name: pickerCopy.pagination.previous })
    ).toBeVisible()
  })

  test('has no serious or critical axe violations searched and with no matches', async ({
    page
  }) => {
    await searchAddresses(page, 'Denmark')
    await expectNoSeriousOrCriticalViolations(page, 'Germinal picker searched')
    await searchAddresses(page, NO_MATCH_QUERY)
    await expectNoSeriousOrCriticalViolations(
      page,
      'Germinal picker with no matches'
    )
  })
})
