import { REVIEW_SLUG } from '../../check-answers/page.js'
import { copy as journeyEn } from '../../journey-copy/copy/copy.en.js'
import { copy as overviewCopy } from '../../hub/copy/copy.en.js'
import { copy as reviewCopy } from '../../check-answers/copy/copy.en.js'
import { expect, test } from '@playwright/test'
import {
  addTransporterOfTypeFromList,
  openTransporterFormOfTypeOnNewNotification,
  backLink,
  continueTransporterType,
  errorSummary,
  errorSummaryLinks,
  expectAddedTransporterFirstAndChosen,
  expectArrivalDetailsOpen,
  expectCaptionAboveHeading,
  expectDocumentsOpen,
  expectNoSeriousOrCriticalViolations,
  expectTransporterListShowsAddedBanner,
  expectTransportersOpen,
  journeyFormOf,
  openOverview,
  openReview,
  openTransporters,
  openTransporterType,
  saveAndContinue,
  saveAndExpectTransporterChosen,
  saveAndReturnToHub,
  signInWithOwnTransporterStore,
  values,
  fillCommercialTransporter,
  fillPrivateTransporter,
  validCommercialTransporter,
  validPrivateTransporter
} from '../../../../../fit/journey.js'
import {
  APPROVED,
  COMMERCIAL,
  NEW,
  PRIVATE,
  parties
} from '../../../../../../../services/transporters/index.js'
import { addressSummary } from '../transporters/address-summary.js'
import { TRANSPORTERS_A_PAGE } from '../transporters/page-size.js'
import { copy as captionCopy } from '../../../flow/section-captions/copy/copy.en.js'
import { copy } from '../copy/copy.en.js'
import { sentenceCasedTransporterName } from '../transporter-add-session.js'

const NO_MATCH_TERM = 'no such transporter'
const MATCHES_EVERY_TRANSPORTER = 'e'
const ADDED_TRANSPORTER_NAMES = [
  'Zeta Haulage 1',
  'Zeta Haulage 2',
  'Zeta Haulage 3'
]
const DOCUMENT_MARKER = 'the document the list opened in'

const transporterRecords = parties()
const approvedRecord = transporterRecords.find(
  (record) => record.status === APPROVED
)
const newRecord = transporterRecords.find((record) => record.status === NEW)
const commercialRecord = transporterRecords.find(
  (record) => record.type === COMMERCIAL && record.approvalNumber
)
const privateRecord = transporterRecords.find(
  (record) => record.type === PRIVATE
)

const transporterRow = (page, name) =>
  page
    .getByRole('row')
    .filter({ has: page.getByRole('cell', { name, exact: true }) })

const rowsOnThePage = (page) =>
  page.getByRole('row').filter({ has: page.getByRole('radio') })

const searchBoxOf = (page) =>
  page.getByLabel(copy.transporters.search.label, { exact: true })

const searchTransporters = async (page, term) => {
  await searchBoxOf(page).fill(term)
  await page
    .getByRole('button', { name: copy.transporters.search.button, exact: true })
    .click()
}

const chosenTransporters = (page) =>
  page.locator('input[name="transporter"]:checked')

const noMatchesMessageOf = (page) =>
  page
    .getByRole('group', { name: copy.transporters.resultsHeading })
    .getByText(copy.transporters.noMatches, { exact: true })

const nextPageLinkOf = (page) =>
  page.getByRole('link', {
    name: new RegExp(`^${copy.transporters.pagination.next}`)
  })

const previousPageLinkOf = (page) =>
  page.getByRole('link', {
    name: new RegExp(`^${copy.transporters.pagination.previous}`)
  })

const markDocument = (page) =>
  page.evaluate((marker) => {
    window.documentMarker = marker
  }, DOCUMENT_MARKER)

const expectSameDocument = async (page) => {
  expect(await page.evaluate(() => window.documentMarker)).toBe(DOCUMENT_MARKER)
}

const expectListedNames = async (page, names) => {
  await expect(rowsOnThePage(page)).toHaveCount(names.length)
  const listedNames = rowsOnThePage(page).locator('td:nth-child(2)')
  await expect
    .poll(async () => (await listedNames.allInnerTexts()).sort())
    .toEqual([...names].sort())
}

const namesOfRecordsWhere = (matches) =>
  transporterRecords.filter(matches).map((record) => record.name)

const submitTransporterNotOnTheList = async (page) => {
  const invalidTransporterId = 'invalid-transporter'
  await page
    .getByRole('radio', { name: values.commercialTransporter.name })
    .evaluate((radio, value) => {
      radio.value = value
      radio.checked = true
    }, invalidTransporterId)
  await saveAndContinue(page).click()
  await expect(errorSummary(page)).toBeVisible()
}

const addPrivateTransporterNamed = async (page, name, overrides = {}) => {
  await fillPrivateTransporter(page, {
    ...validPrivateTransporter,
    ...overrides,
    nameOrOrganisationName: name
  })
  await saveAndContinue(page).click()
  await expectTransportersOpen(page)
}

const signInWithTransportersAdded = async (page, names) => {
  await signInWithOwnTransporterStore(page)
  await openTransporterFormOfTypeOnNewNotification(page, PRIVATE)
  for (const [index, name] of names.entries()) {
    if (index > 0) {
      await addTransporterOfTypeFromList(page, PRIVATE)
    }
    await addPrivateTransporterNamed(page, name)
  }
}

const firstListedRow = async (page) => {
  const row = rowsOnThePage(page).first()
  const name = (await row.getByRole('cell').nth(1).textContent()).trim()
  return { name, radio: row.getByRole('radio') }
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
    await signInWithOwnTransporterStore(page)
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

  test('carries the introduction and the authorisation guidance above the list', async ({
    page
  }) => {
    await openTransporters(page)

    const { guidance, intro } = copy.transporters
    await expect(page.getByText(intro)).toBeVisible()
    await expect(page.getByText(guidance.authorisationLead)).toBeVisible()
    for (const condition of guidance.authorisationConditions) {
      await expect(page.getByText(condition)).toBeVisible()
    }
    const link = page.getByRole('link', { name: guidance.linkText })
    await expect(link).toHaveAttribute('href', guidance.linkHref)
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(page.getByText(guidance.daeraValid)).toBeVisible()
    await expect(page.getByText(guidance.euNotValid)).toBeVisible()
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
    listUrl.search = `?from=${REVIEW_SLUG}`
    await page.goto(listUrl.toString())
    await expectTransportersOpen(page)
    const listBackHref = await backLink(page).getAttribute('href')
    await page.getByRole('button', { name: copy.transporters.add }).click()

    await backLink(page).click()

    await expectTransportersOpen(page)
    await expect(page).toHaveURL(new RegExp(`\\?from=${REVIEW_SLUG}$`))
    await expect(backLink(page)).toHaveAttribute('href', listBackHref)
  })
})

test.describe('the germinal transporter list Back link', () => {
  test.beforeEach(async ({ page }) => {
    await signInWithOwnTransporterStore(page)
  })

  test('goes to arrival details when the list is reached from that page', async ({
    page
  }) => {
    await openTransporters(page)

    await backLink(page).click()

    await expectArrivalDetailsOpen(page)
  })

  test('goes to the overview when the list is opened from its transporter row', async ({
    page
  }) => {
    await openTransporters(page)
    await openOverview(page)
    await page
      .getByRole('link', { name: overviewCopy.rows.transporter.title })
      .click()
    await expectTransportersOpen(page)

    await backLink(page).click()

    await expect(
      page.getByRole('heading', { level: 1, name: overviewCopy.title })
    ).toBeVisible()
  })

  test('goes to the review when the list is opened from its transporter Change link', async ({
    page
  }) => {
    await openReview(page)
    await page
      .getByRole('link', {
        name: new RegExp(`^Change ${reviewCopy.hidden.cards.transportDetails}`)
      })
      .click()
    await expectTransportersOpen(page)

    await backLink(page).click()

    await expect(
      page.getByRole('heading', { level: 1, name: reviewCopy.title })
    ).toBeVisible()
  })
})

test.describe('adding a transporter to the germinal list', () => {
  test.beforeEach(async ({ page }) => {
    await signInWithOwnTransporterStore(page)
  })

  for (const { transporterType, fill, transporter } of [
    {
      transporterType: COMMERCIAL,
      fill: fillCommercialTransporter,
      transporter: validCommercialTransporter
    },
    {
      transporterType: PRIVATE,
      fill: fillPrivateTransporter,
      transporter: validPrivateTransporter
    }
  ]) {
    test(`adds a ${transporterType} transporter, listing it first and checked under the named success banner`, async ({
      page
    }) => {
      await openTransporterFormOfTypeOnNewNotification(page, transporterType)
      await fill(page)
      await saveAndContinue(page).click()

      await expectAddedTransporterFirstAndChosen(page, {
        name: sentenceCasedTransporterName(transporter.nameOrOrganisationName),
        cellText: transporter.nameOrOrganisationName
      })
    })
  }

  test('reloading the list afterwards shows the same rows with no banner', async ({
    page
  }) => {
    await openTransporterFormOfTypeOnNewNotification(page, PRIVATE)
    await fillPrivateTransporter(page)
    await saveAndContinue(page).click()
    await expectTransporterListShowsAddedBanner(
      page,
      sentenceCasedTransporterName(
        validPrivateTransporter.nameOrOrganisationName
      )
    )
    const listedRows = await rowsOnThePage(page).allTextContents()

    await page.reload()

    await expect(
      page.getByText(copy.transporters.addedBanner.title)
    ).toHaveCount(0)
    await expect(rowsOnThePage(page)).toHaveText(listedRows)
    await expect(
      page.getByRole('radio', {
        name: validPrivateTransporter.nameOrOrganisationName
      })
    ).toBeChecked()
  })

  test('lists one row for two transporters added under one name, carrying the newest address, and reopens with it checked', async ({
    page
  }) => {
    const sharedName = 'Twin Peaks Haulage'
    const newestAddressLine1 = '22 Avenue des Fermes'
    await openTransporterFormOfTypeOnNewNotification(page, PRIVATE)
    await addPrivateTransporterNamed(page, sharedName)
    await addTransporterOfTypeFromList(page, PRIVATE)
    await addPrivateTransporterNamed(page, sharedName, {
      addressLine1: newestAddressLine1
    })

    const rows = transporterRow(page, sharedName)
    await expect(rows).toHaveCount(1)
    await expect(rows).toContainText(newestAddressLine1)
    const listUrl = page.url().split('?')[0]
    await saveAndReturnToHub(page).click()
    await expect(
      page.getByRole('heading', { level: 1, name: overviewCopy.title })
    ).toBeVisible()
    await page.goto(listUrl)

    await expect(rows.getByRole('radio')).toBeChecked()
  })
})

test.describe('germinal transporter list rows', () => {
  test.beforeEach(async ({ page }) => {
    await signInWithOwnTransporterStore(page)
  })

  test('lists the transporters the service ships in headed columns, each row showing its name, address, approval number, type and status', async ({
    page
  }) => {
    await openTransporters(page)

    for (const heading of Object.values(copy.transporters.table)) {
      await expect(
        page.getByRole('columnheader', { name: heading, exact: true })
      ).toHaveCount(1)
    }

    for (const record of transporterRecords) {
      const row = transporterRow(page, record.name)
      await expect(row).toHaveCount(1)
      await expect(row.getByRole('radio')).toBeVisible()
      await expect(row.getByRole('cell').nth(1)).toHaveText(record.name)
      await expect(row.getByRole('cell').nth(2)).toHaveText(
        addressSummary(record.address)
      )
      await expect(row.getByRole('cell').nth(3)).toHaveText(
        record.approvalNumber ?? journeyEn.notApplicable
      )
      await expect(row.getByRole('cell').nth(4)).toHaveText(
        copy.transporters.types[record.type]
      )
      await expect(row.getByRole('cell').nth(5)).toHaveText(
        copy.transporters.statuses[record.status]
      )
    }
  })

  test('every row ends with a View details link naming its own transporter', async ({
    page
  }) => {
    await openTransporters(page)

    for (const record of transporterRecords) {
      await expect(
        transporterRow(page, record.name)
          .getByRole('cell')
          .last()
          .getByRole('link', {
            name: `${copy.transporters.viewDetails} ${record.name}`,
            exact: true
          })
      ).toBeVisible()
    }
  })

  test('tags an approved transporter with the green tag and a newly added one with the magenta tag', async ({
    page
  }) => {
    await openTransporters(page)

    const approvedTag = transporterRow(page, approvedRecord.name).getByText(
      copy.transporters.statuses[APPROVED],
      { exact: true }
    )
    const newTag = transporterRow(page, newRecord.name).getByText(
      copy.transporters.statuses[NEW],
      { exact: true }
    )
    await expect(approvedTag).toHaveClass('govuk-tag govuk-tag--green')
    await expect(newTag).toHaveClass('govuk-tag govuk-tag--magenta')
  })
})

test.describe('filtering the germinal transporter list as the trader types', () => {
  test.beforeEach(async ({ page }) => {
    await signInWithOwnTransporterStore(page)
    await openTransporters(page)
  })

  test('narrows the list to the transporters of a type when its word is typed, in the same document', async ({
    page
  }) => {
    await markDocument(page)

    await searchBoxOf(page).fill(copy.transporters.types[PRIVATE])

    await expectListedNames(
      page,
      namesOfRecordsWhere((record) => record.type === PRIVATE)
    )
    await expectSameDocument(page)
  })

  test('narrows the list to the transporters of a status when its word is typed', async ({
    page
  }) => {
    await searchBoxOf(page).fill(copy.transporters.statuses[NEW])

    await expectListedNames(
      page,
      namesOfRecordsWhere((record) => record.status === NEW)
    )
  })

  test('announces the number shown', async ({ page }) => {
    await searchBoxOf(page).fill(privateRecord.name)

    await expect(page.getByRole('status')).toHaveText(
      copy.transporters.resultsCount(1, 1)
    )
  })

  test('says so in place of the table when nothing matches', async ({
    page
  }) => {
    await searchBoxOf(page).fill(NO_MATCH_TERM)

    await expect(noMatchesMessageOf(page)).toBeVisible()
    await expect(page.getByRole('status')).toHaveText(
      copy.transporters.noMatches
    )
    await expect(page.getByRole('table')).toBeHidden()
  })

  test('saves the transporter ticked before a search left it off the list', async ({
    page
  }) => {
    await page
      .getByRole('radio', { name: values.commercialTransporter.name })
      .check()

    await searchBoxOf(page).fill(privateRecord.name)
    await expect(
      transporterRow(page, values.commercialTransporter.name)
    ).toHaveCount(0)

    await saveAndExpectTransporterChosen(page, values.commercialTransporter)
  })
})

test.describe('paging the germinal transporter list', () => {
  test.beforeEach(async ({ page }) => {
    await signInWithTransportersAdded(page, ADDED_TRANSPORTER_NAMES)
  })

  test('shows eight transporters a page with the paging links, and the rest on the next page, in the same document', async ({
    page
  }) => {
    await markDocument(page)
    await expect(rowsOnThePage(page)).toHaveCount(TRANSPORTERS_A_PAGE)
    await expect(previousPageLinkOf(page)).toHaveCount(0)

    await nextPageLinkOf(page).click()

    await expect(rowsOnThePage(page)).toHaveCount(
      ADDED_TRANSPORTER_NAMES.length + parties().length - TRANSPORTERS_A_PAGE
    )
    await expect(nextPageLinkOf(page)).toHaveCount(0)
    await expectSameDocument(page)
  })

  test('shows no paging links when the search leaves eight or fewer', async ({
    page
  }) => {
    await searchBoxOf(page).fill('Zeta')

    await expect(rowsOnThePage(page)).toHaveCount(
      ADDED_TRANSPORTER_NAMES.length
    )
    await expect(nextPageLinkOf(page)).toHaveCount(0)
  })

  test('searches every page, starting at the first, and keeps the term and the chosen transporter in its links', async ({
    page
  }) => {
    const chosenId = await chosenTransporters(page).getAttribute('value')
    await nextPageLinkOf(page).click()
    await expect(previousPageLinkOf(page)).toBeVisible()

    await searchBoxOf(page).fill(MATCHES_EVERY_TRANSPORTER)

    await expect(previousPageLinkOf(page)).toHaveCount(0)
    await expect(rowsOnThePage(page)).toHaveCount(TRANSPORTERS_A_PAGE)
    await expect(nextPageLinkOf(page)).toHaveAttribute('href', /search=e(&|$)/)
    await expect(nextPageLinkOf(page)).toHaveAttribute(
      'href',
      new RegExp(`selected=${chosenId}(&|$)`)
    )
  })

  test('saves the transporter ticked on one page after moving to another', async ({
    page
  }) => {
    await page
      .getByRole('radio', { name: values.commercialTransporter.name })
      .check()
    await nextPageLinkOf(page).click()
    await expect(nextPageLinkOf(page)).toHaveCount(0)

    await saveAndExpectTransporterChosen(page, values.commercialTransporter)
  })

  test('opens on the page holding the saved transporter, with its radio checked', async ({
    page
  }) => {
    await nextPageLinkOf(page).click()
    await expect(previousPageLinkOf(page)).toBeVisible()
    const { name, radio } = await firstListedRow(page)
    await radio.check()

    await saveAndExpectTransporterChosen(page, { name })

    await expect(previousPageLinkOf(page)).toBeVisible()
  })

  test('has no serious or critical axe violations with the paging links shown', async ({
    page
  }) => {
    await expect(nextPageLinkOf(page)).toBeVisible()

    await expectNoSeriousOrCriticalViolations(page, 'Paged transporter list')
  })
})

test.describe('paging the germinal transporter list without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test.beforeEach(async ({ page }) => {
    await signInWithTransportersAdded(page, ADDED_TRANSPORTER_NAMES)
  })

  test('moves to the next page on the server, keeping the search term', async ({
    page
  }) => {
    await searchTransporters(page, MATCHES_EVERY_TRANSPORTER)

    await nextPageLinkOf(page).click()

    await expect(page).toHaveURL(/page=2/)
    await expect(searchBoxOf(page)).toHaveValue(MATCHES_EVERY_TRANSPORTER)
    await expect(previousPageLinkOf(page)).toBeVisible()
  })

  test('saves a transporter picked on the second page', async ({ page }) => {
    await nextPageLinkOf(page).click()
    const { name, radio } = await firstListedRow(page)
    await radio.check()

    await saveAndExpectTransporterChosen(page, { name })
  })
})

test.describe('searching the germinal transporter list without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test.beforeEach(async ({ page }) => {
    await signInWithOwnTransporterStore(page)
  })

  test('searching by name leaves only the matching transporter on the list', async ({
    page
  }) => {
    await openTransporters(page)
    await searchTransporters(page, privateRecord.name)

    await expectListedNames(page, [privateRecord.name])
  })

  test('searching by address finds the transporter at it', async ({ page }) => {
    await openTransporters(page)
    await searchTransporters(page, privateRecord.address.postcode)

    await expectListedNames(page, [privateRecord.name])
  })

  test('searching by approval number finds the transporter it belongs to', async ({
    page
  }) => {
    await openTransporters(page)
    await searchTransporters(page, commercialRecord.approvalNumber)

    await expectListedNames(page, [commercialRecord.name])
  })

  test('searching by type leaves only the transporters of that type on the list', async ({
    page
  }) => {
    await openTransporters(page)
    await searchTransporters(page, copy.transporters.types[COMMERCIAL])

    await expectListedNames(
      page,
      namesOfRecordsWhere((record) => record.type === COMMERCIAL)
    )
  })

  test('searching by status leaves only the transporters of that status on the list', async ({
    page
  }) => {
    await openTransporters(page)
    await searchTransporters(page, copy.transporters.statuses[NEW])

    await expectListedNames(
      page,
      namesOfRecordsWhere((record) => record.status === NEW)
    )
  })

  test('says so when nothing matches, rather than showing an empty table or an error', async ({
    page
  }) => {
    await openTransporters(page)
    await searchTransporters(page, NO_MATCH_TERM)

    await expect(noMatchesMessageOf(page)).toBeVisible()
    await expect(page.getByRole('table')).toBeHidden()
    await expect(errorSummary(page)).toHaveCount(0)
  })

  test('adds a transporter, listing it first and checked', async ({ page }) => {
    await openTransporterFormOfTypeOnNewNotification(page, PRIVATE)
    await fillPrivateTransporter(page)
    await saveAndContinue(page).click()

    await expectAddedTransporterFirstAndChosen(page, {
      name: sentenceCasedTransporterName(
        validPrivateTransporter.nameOrOrganisationName
      ),
      cellText: validPrivateTransporter.nameOrOrganisationName
    })
  })
})

test.describe('germinal transporter pages accessibility', () => {
  test.beforeEach(async ({ page }) => {
    await signInWithOwnTransporterStore(page)
  })

  test('the list with nothing chosen has no serious or critical axe violations', async ({
    page
  }) => {
    await openTransporters(page)

    await expectNoSeriousOrCriticalViolations(page, 'Transporter list')
  })

  test('the list with a refused pick has no serious or critical axe violations', async ({
    page
  }) => {
    await openTransporters(page)
    await submitTransporterNotOnTheList(page)

    await expectNoSeriousOrCriticalViolations(page, 'Transporter list, error')
  })

  test('the type question has no serious or critical axe violations', async ({
    page
  }) => {
    await openTransporterType(page)

    await expectNoSeriousOrCriticalViolations(page, 'Transporter type')
  })

  for (const transporterType of [COMMERCIAL, PRIVATE]) {
    test(`the ${transporterType} add form has no serious or critical axe violations`, async ({
      page
    }) => {
      await openTransporterFormOfTypeOnNewNotification(page, transporterType)

      await expectNoSeriousOrCriticalViolations(
        page,
        `${transporterType} transporter details`
      )
    })
  }
})

test.describe('Save and return to overview on the germinal transporter list', () => {
  test.beforeEach(async ({ page }) => {
    await signInWithOwnTransporterStore(page)
  })

  test('with nothing chosen stays on the list with the message in the summary and inline, leaves every transporter unchosen and saves nothing', async ({
    page
  }) => {
    await openTransporters(page)
    const listUrl = page.url()
    const message = copy.transporters.errors.transporterRequired

    await saveAndReturnToHub(page).click()

    await expectTransportersOpen(page)
    await expect(errorSummary(page).getByRole('link')).toHaveText([message])
    await expect(
      page.getByRole('group', { name: copy.transporters.resultsHeading })
    ).toHaveAccessibleDescription(`Error: ${message}`)
    await expect(chosenTransporters(page)).toHaveCount(0)

    await page.goto(listUrl)
    await expectTransportersOpen(page)
    await expect(transporterRow(page, approvedRecord.name)).toHaveCount(1)
    await expect(chosenTransporters(page)).toHaveCount(0)
  })
})
