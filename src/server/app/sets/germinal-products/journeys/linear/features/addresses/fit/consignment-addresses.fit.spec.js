import { expect, test } from '@playwright/test'
import {
  BASE,
  addressesSection,
  expectCaptionAboveHeading,
  expectNoSeriousOrCriticalViolations,
  fillAddressSectionFromSameAs,
  journeyIdFromPage,
  openAddresses,
  openPartyPicker,
  paragraphFollowing,
  partyPickerName,
  pickEveryParty,
  pickParty,
  signIn,
  values,
  withoutJavaScript
} from '../../../../../../../../../../fit/germinal-products-journey.js'
import { copy as sectionCaptionCopy } from '../../../flow/section-captions/copy/copy.en.js'
import { copy } from '../copy/copy.en.js'
import { PARTIES, partyOf } from '../parties.js'

const PLACE_OF_ORIGIN = partyOf('placeOfOrigin')
const CONSIGNOR = partyOf('consignor')
const CONSIGNEE = partyOf('consignee')
const IMPORTER = partyOf('importer')
const PLACE_OF_DESTINATION = partyOf('placeOfDestination')

const partySectionTitles = (page) =>
  page.getByRole('main').getByRole('heading', { level: 2 })

const removeButtonFor = (page, party) =>
  addressesSection(page, party.title).getByRole('button', {
    name: `${copy.page.remove} ${party.title.toLowerCase()}`
  })

const changeLinkFor = (page, party) =>
  addressesSection(page, party.title).getByRole('link', {
    name: copy.page.change
  })

const expectSectionHoldsAddressOf = async (page, party) => {
  await expect(
    addressesSection(page, party.title).getByText(
      partyPickerName(values[party.id]),
      { exact: true }
    )
  ).toBeVisible()
}

const expectSectionOffersAddLink = async (page, party) => {
  await expect(
    addressesSection(page, party.title).getByRole('link', {
      name: party.add,
      exact: true
    })
  ).toBeVisible()
}

const hrefsAndActionOfForm = async (page) => {
  const form = page.locator('form[method="post"]')
  const hrefs = await form
    .locator('a[href]')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')))
  const action = await form.evaluate((element) => element.action)
  return [...hrefs, action]
}

const expectEveryLinkUnderThisNotification = async (page) => {
  const notificationPath = new URL(
    `${BASE}/notifications/${journeyIdFromPage(page)}`,
    page.url()
  ).pathname
  const targets = await hrefsAndActionOfForm(page)
  expect(targets.length).toBeGreaterThan(0)
  for (const target of targets) {
    expect(new URL(target, page.url()).pathname).toMatch(
      new RegExp(`^${notificationPath}(/|$)`)
    )
  }
}

test.describe('germinal consignment addresses page', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openAddresses(page)
  })

  test('opens after the main import reason page with the caption, heading and intro', async ({
    page
  }) => {
    await expectCaptionAboveHeading(page, {
      captionText: sectionCaptionCopy.sections.addresses,
      headingName: copy.page.title
    })
    await expect(page.getByText(copy.page.intro, { exact: true })).toBeVisible()
  })

  test('shows exactly the five party sections in order, each with its hint and its add link', async ({
    page
  }) => {
    await expect(partySectionTitles(page)).toHaveText(
      PARTIES.map(({ title }) => title)
    )
    for (const party of PARTIES) {
      const section = addressesSection(page, party.title)
      await expect(section.getByText(party.hint, { exact: true })).toBeVisible()
      await expect(section.getByRole('link')).toHaveText([party.add])
    }
  })

  test('words the place of origin and place of destination hints for germinal products', async ({
    page
  }) => {
    await expect(
      page.getByText(
        'The address where the consignment begins its journey to Great Britain',
        { exact: true }
      )
    ).toBeVisible()
    await expect(
      page.getByText(
        'This is where the consignment will be unloaded. If a health certificate is required, it will show this address.',
        { exact: true }
      )
    ).toBeVisible()
  })

  test('opens the party picker from each add link and returns the chosen address with a Change link', async ({
    page
  }) => {
    await pickParty(page, CONSIGNOR)

    await expectSectionHoldsAddressOf(page, CONSIGNOR)
    await expect(changeLinkFor(page, CONSIGNOR)).toBeVisible()
    await page.reload()
    await expectSectionHoldsAddressOf(page, CONSIGNOR)
  })

  test('opens the consignor picker under this notification in the germinal products set from Add a consignor', async ({
    page
  }) => {
    const reference = journeyIdFromPage(page)

    await openPartyPicker(page, CONSIGNOR)

    expect(new URL(page.url()).pathname).toBe(
      `${BASE}/notifications/${reference}/${CONSIGNOR.slug}`
    )
  })

  test('saves an address on its own notification only', async ({ page }) => {
    await pickParty(page, CONSIGNOR)

    await page.goto(BASE)
    await openAddresses(page)

    await expectSectionOffersAddLink(page, CONSIGNOR)
  })

  test('opens every link and the form of the page under this notification', async ({
    page
  }) => {
    await expectEveryLinkUnderThisNotification(page)
    await pickEveryParty(page, PARTIES)
    await expectEveryLinkUnderThisNotification(page)
  })

  test('has no serious or critical axe violations empty and complete', async ({
    page
  }) => {
    await expectNoSeriousOrCriticalViolations(page, 'Germinal addresses empty')
    await pickEveryParty(page, PARTIES)
    await expectNoSeriousOrCriticalViolations(
      page,
      'Germinal addresses complete'
    )
  })
})

test.describe('germinal consignment addresses page, same as', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openAddresses(page)
    await pickParty(page, PLACE_OF_ORIGIN)
    await pickParty(page, CONSIGNEE)
  })

  test('offers the consignor the place of origin and the importer and place of destination the consignee', async ({
    page
  }) => {
    await expect(
      addressesSection(page, CONSIGNOR.title).getByRole('button', {
        name: copy.page.sameAs.placeOfOrigin
      })
    ).toBeVisible()
    for (const party of [IMPORTER, PLACE_OF_DESTINATION]) {
      await expect(
        addressesSection(page, party.title).getByRole('button', {
          name: copy.page.sameAs.consignee
        })
      ).toBeVisible()
    }
  })

  test('copies the source address into the section when a same as button is pressed', async ({
    page
  }) => {
    await fillAddressSectionFromSameAs(page, {
      sectionTitle: CONSIGNOR.title,
      sameAsLabel: copy.page.sameAs.placeOfOrigin,
      addressName: partyPickerName(values.placeOfOrigin)
    })
  })
})

test.describe('germinal consignment addresses page, remove', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await openAddresses(page)
    await pickEveryParty(page, PARTIES)
  })

  test('names each Remove button for its party to a screen reader', async ({
    page
  }) => {
    for (const party of PARTIES) {
      await expect(removeButtonFor(page, party)).toBeVisible()
      await expect(removeButtonFor(page, party)).toHaveAccessibleName(
        `${copy.page.remove} ${party.title.toLowerCase()}`
      )
    }
  })

  test('offers Change, Edit details and Remove for its party in each section holding an address', async ({
    page
  }) => {
    for (const party of PARTIES) {
      const partyName = party.title.toLowerCase()

      await expect(
        addressesSection(page, party.title).getByRole('link')
      ).toHaveText([
        `${copy.page.change} ${partyName}`,
        `${copy.page.editDetails} ${partyName}`
      ])
      await expect(
        addressesSection(page, party.title).getByRole('button')
      ).toHaveText([`${copy.page.remove} ${partyName}`])
    }
  })

  test('shows the add link back for the removed party and keeps every other address', async ({
    page
  }) => {
    await removeButtonFor(page, CONSIGNEE).click()

    await expectSectionOffersAddLink(page, CONSIGNEE)
    for (const party of PARTIES.filter(({ id }) => id !== CONSIGNEE.id)) {
      await expectSectionHoldsAddressOf(page, party)
    }
  })

  test('removes the party without JavaScript', async ({ page, browser }) => {
    await withoutJavaScript(page, browser, async (plainPage) => {
      await removeButtonFor(plainPage, IMPORTER).click()

      await expectSectionOffersAddLink(plainPage, IMPORTER)
      await expectSectionHoldsAddressOf(plainPage, CONSIGNOR)
    })
  })

  test('keeps the place of origin hint under its heading after a removal', async ({
    page
  }) => {
    await removeButtonFor(page, PLACE_OF_ORIGIN).click()

    await expect(
      paragraphFollowing(
        page.getByRole('heading', { level: 2, name: PLACE_OF_ORIGIN.title })
      )
    ).toHaveText(PLACE_OF_ORIGIN.hint)
  })
})

test('a germinal notification opens no county parish holding or permanent address page', async ({
  page
}) => {
  await signIn(page)
  await openAddresses(page)

  const journeyId = journeyIdFromPage(page)
  const cphNumberResponse = await page.goto(
    `${BASE}/notifications/${journeyId}/cph-number`
  )
  const permanentAddressResponse = await page.goto(
    `${BASE}/notifications/${journeyId}/permanent-address`
  )

  expect(cphNumberResponse.status()).toBe(404)
  expect(permanentAddressResponse.status()).toBe(404)
})

test('the back link of a party picker returns to the addresses page', async ({
  page
}) => {
  await signIn(page)
  await openAddresses(page)
  await openPartyPicker(page, PLACE_OF_ORIGIN)

  await page.getByRole('link', { name: 'Back', exact: true }).click()

  await expect(
    page.getByRole('heading', { level: 1, name: copy.page.title })
  ).toBeVisible()
})
