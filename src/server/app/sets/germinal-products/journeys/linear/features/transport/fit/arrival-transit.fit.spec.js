import { expect, test } from '@playwright/test'
import {
  addTransitCountry,
  journeyIdFromPage,
  answerArrivalDetailsBy,
  chooseTypeAheadOption,
  expectCaptionAboveHeading,
  expectTransitCountriesOpen,
  expectTransportersOpen,
  chooseMeansOfTransport,
  notificationUrl,
  openArrivalDetails,
  saveAndContinue,
  signIn,
  AIR
} from '../../../../../../../../../../fit/germinal-products-journey.js'
import { countryAndSubdivisionEntriesNamedWithCountry } from '../../../../../../../services/_capture/fixtures.js'
import { copy as captionCopy } from '../../../flow/section-captions/copy/copy.en.js'
import { MAX_TRANSITED_COUNTRIES } from '../transit-countries/validate.js'
import { copy } from '../copy/copy.en.js'

const ROAD = 'ROAD_VEHICLE'
const RAIL = 'RAILWAY'

const openPage = (page, slug) =>
  page.goto(notificationUrl(journeyIdFromPage(page), slug))

const openTransitCountriesByAddress = (page) =>
  openPage(page, 'transit-countries')

const arriveBy = async (page, meansOfTransport) => {
  await openArrivalDetails(page)
  await answerArrivalDetailsBy(page, meansOfTransport)
}

const openTransitCountries = async (page) => {
  await arriveBy(page, ROAD)
  await expectTransitCountriesOpen(page)
}

const transitCountryLabel = copy.transitCountries.country.label

const removeControl = (page, name) =>
  page.getByRole('button', { name: `Remove ${name}` })

const addTwelveCountries = async (page) => {
  const names = countryAndSubdivisionEntriesNamedWithCountry()
    .slice(0, MAX_TRANSITED_COUNTRIES)
    .map(({ name }) => name)
  for (const name of names) {
    await addTransitCountry(page, name)
  }
  return names
}

test.describe('germinal arrival details', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('asks the five arrival questions in order, under the Transport and arrival caption', async ({
    page
  }) => {
    await openArrivalDetails(page)

    const labels = [
      copy.portOfEntry.arrivalDate.label,
      copy.portOfEntry.port.label,
      copy.portOfEntry.means.label,
      copy.portOfEntry.identification.label,
      copy.portOfEntry.documentReference.label
    ]
    const positions = []
    for (const label of labels) {
      const box = await page.getByLabel(label).first().boundingBox()
      positions.push(box.y)
    }
    expect(positions).toEqual([...positions].sort((a, b) => a - b))
    await expectCaptionAboveHeading(page, {
      captionText: captionCopy.sections.transportAndArrival,
      headingName: copy.portOfEntry.title
    })
  })

  test('hints the arrival date, port, transport identification and document reference, and sets the five question labels in the medium size', async ({
    page
  }) => {
    await openArrivalDetails(page)

    await expect(page.locator('form label.govuk-label--m')).toHaveText([
      'Arrival date at port of entry',
      'Port of entry',
      'Means of transport to the port of entry',
      'Transport identification',
      'Transport document reference'
    ])
    await expect(page.locator('#arrivalDateAtPort-hint')).toHaveText(
      'The expected date of arrival at the port of entry. For example, 27/3/2026'
    )
    await expect(page.locator('#portOfEntry-hint')).toHaveText(
      'Select where the transporter will enter with the consignment. Start typing to search by port or airport name or code.'
    )
    const identificationHint = page.locator('#transportIdentification-hint')
    await expect(identificationHint.locator('p')).toHaveText(
      'Enter one of the following:'
    )
    await expect(identificationHint.locator('li')).toHaveText([
      'flight number',
      'train number',
      'road vehicle registration number',
      'vessel name (for ferries, also the road vehicle registration number)'
    ])
    await expect(page.locator('#transportDocumentReference-hint')).toHaveText(
      'Enter the reference number on the air waybill, bill of lading, sea waybill, road consignment note (CMR) or other transport document.'
    )
  })

  test('offers Select one, Air, Rail, Road and Sea as the means of transport, shows Select a port in the empty port search and No ports found for text matching no port', async ({
    page
  }) => {
    await openArrivalDetails(page)

    await expect(
      page.getByLabel(copy.portOfEntry.means.label).locator('option')
    ).toHaveText(['Select one', 'Air', 'Rail', 'Road', 'Sea'])
    const portSearch = page.locator('input#portOfEntry')
    await expect(portSearch).toHaveValue('')
    await expect(portSearch).toHaveAttribute('placeholder', 'Select a port')
    await portSearch.fill('Qzxq')
    await expect(
      page.getByRole('option', { name: 'No ports found', exact: true })
    ).toBeVisible()
  })

  test.describe('where Save and continue goes', () => {
    for (const [name, means] of [
      ['Rail', RAIL],
      ['Road', ROAD]
    ]) {
      test(`opens transit countries for ${name}`, async ({ page }) => {
        await arriveBy(page, means)

        await expectTransitCountriesOpen(page)
      })
    }

    test('opens the transporter list for Air', async ({ page }) => {
      await arriveBy(page, AIR)

      await expectTransportersOpen(page)
    })

    test('opens the transporter list for Sea', async ({ page }) => {
      await arriveBy(page, 'VESSEL')

      await expectTransportersOpen(page)
    })
  })

  test('clears the saved transit countries when arrival is saved by air, so the list is empty when road is chosen again', async ({
    page
  }) => {
    await openTransitCountries(page)
    await addTransitCountry(page, 'France')
    await saveAndContinue(page).click()
    await expectTransportersOpen(page)
    await openPage(page, 'port-of-entry')
    await chooseMeansOfTransport(page, AIR)
    await saveAndContinue(page).click()
    await expectTransportersOpen(page)
    await openPage(page, 'port-of-entry')
    await chooseMeansOfTransport(page, ROAD)
    await saveAndContinue(page).click()

    await expectTransitCountriesOpen(page)
    await expect(removeControl(page, 'France')).toHaveCount(0)
  })
})

test.describe('germinal transit countries', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('heads transit countries with its caption, browser title, search label and hint', async ({
    page
  }) => {
    await openTransitCountries(page)

    await expect(page).toHaveTitle(
      /^Transit countries - Import notification service - GOV\.UK$/
    )
    await expectCaptionAboveHeading(page, {
      captionText: 'Movement',
      headingName: 'Which countries will the consignment travel through?'
    })
    await expect(page.getByLabel('Enter a country')).toBeVisible()
    await expect(page.locator('#transitedCountry-hint')).toHaveText(
      'Enter each country that the consignment will travel through'
    )
  })

  test('offers every country and subdivision, each subdivision as "<territory> (<parent>)", in alphabetical order by that label', async ({
    page
  }) => {
    await openTransitCountries(page)

    const offered = countryAndSubdivisionEntriesNamedWithCountry().map(
      ({ name }) => name
    )
    expect(offered).toEqual([...offered].sort((a, b) => a.localeCompare(b)))
    await expect(
      page.locator('select[name="transitedCountry"] option')
    ).toHaveText([copy.transitCountries.country.selectText, ...offered])
    const subdivision = offered.find((name) => name.includes('('))
    await chooseTypeAheadOption(page, {
      label: transitCountryLabel,
      query: subdivision,
      optionName: subdivision
    })
    await page
      .getByRole('button', { name: copy.transitCountries.add, exact: true })
      .click()
    await expect(
      page.getByRole('cell', { name: subdivision, exact: true })
    ).toBeVisible()
  })

  test('lists added countries under a Country heading in the order added, each with its own Remove control, and again on return', async ({
    page
  }) => {
    await openTransitCountries(page)
    await addTransitCountry(page, 'France')
    await addTransitCountry(page, 'Belgium')

    await expect(
      page.getByRole('columnheader', {
        name: copy.transitCountries.table.country
      })
    ).toBeVisible()
    await expect(removeControl(page, 'France')).toBeVisible()
    await expect(removeControl(page, 'Belgium')).toBeVisible()
    await saveAndContinue(page).click()
    await expectTransportersOpen(page)
    await openTransitCountriesByAddress(page)

    const cells = page.getByRole('cell', { name: /^(France|Belgium)$/ })
    await expect(cells).toHaveText(['France', 'Belgium'])
  })

  test('takes away only France when its Remove control is used, leaving Belgium listed', async ({
    page
  }) => {
    await openTransitCountries(page)
    await addTransitCountry(page, 'France')
    await addTransitCountry(page, 'Belgium')

    await removeControl(page, 'France').click()

    const cells = page.getByRole('cell', { name: /^(France|Belgium)$/ })
    await expect(cells).toHaveText(['Belgium'])
    await expect(removeControl(page, 'Belgium')).toBeVisible()
  })

  test('shows the limit message in place of the search once twelve countries are added', async ({
    page
  }) => {
    await openTransitCountries(page)
    await addTwelveCountries(page)

    await expect(
      page.getByText(
        'Maximum of 12 countries reached. Remove a country to add another.',
        { exact: true }
      )
    ).toBeVisible()
    await expect(page.getByLabel(transitCountryLabel)).toHaveCount(0)
    await expect(
      page.getByRole('button', { name: copy.transitCountries.add, exact: true })
    ).toHaveCount(0)
  })

  test('shows the search and the Add country button again once a country is removed at the limit', async ({
    page
  }) => {
    await openTransitCountries(page)
    const added = await addTwelveCountries(page)

    await page
      .getByRole('button', { name: `Remove ${added[0]}`, exact: true })
      .click()

    await expect(page.getByLabel(transitCountryLabel)).toBeVisible()
    await expect(
      page.getByRole('button', { name: copy.transitCountries.add, exact: true })
    ).toBeVisible()
  })

  test('opens the transporter list on Save and continue with no country added', async ({
    page
  }) => {
    await openTransitCountries(page)

    await saveAndContinue(page).click()

    await expectTransportersOpen(page)
  })

  test('opens the transporter list on Save and continue with a country added, and again once it is removed', async ({
    page
  }) => {
    await openTransitCountries(page)
    await addTransitCountry(page, 'France')
    await saveAndContinue(page).click()
    await expectTransportersOpen(page)
    await openTransitCountriesByAddress(page)
    await removeControl(page, 'France').click()
    await expect(removeControl(page, 'France')).toHaveCount(0)

    await saveAndContinue(page).click()

    await expectTransportersOpen(page)
  })

  test('shows the overview when opened with air saved as the means of transport', async ({
    page
  }) => {
    await arriveBy(page, AIR)
    await expectTransportersOpen(page)

    await page.goto(page.url().replace(/transporters.*$/, 'transit-countries'))

    await expect(page).toHaveURL(/\/notifications\/[^/]+$/)
  })
})
