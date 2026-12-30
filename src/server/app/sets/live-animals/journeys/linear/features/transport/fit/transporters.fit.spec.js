import { copy as journeyEn } from '../../journey-copy/copy/copy.en.js'
import { expect, test } from '@playwright/test'
import {
  BASE,
  FORM_GROUP_ANCESTOR_XPATH,
  PHONE_VIEWPORT,
  answerTransporterType,
  cannedCommercialTransporter,
  cannedPrivateTransporter,
  cancelAndReturnToDashboard,
  chooseTransporterType,
  contentWidthOf,
  continueTransporterType,
  errorSummary,
  errorSummaryLinks,
  followErrorLinkToField,
  expectAddedTransporterFirstAndChosen,
  expectCaptionAboveHeading,
  expectNoSeriousOrCriticalViolations,
  expectPageNotFoundAt,
  expectPageEndsWithPrimaryAlone,
  expectPageEndsWithPrimaryAndCancel,
  expectSearchBoxJoinedToItsButton,
  expectStyle,
  expectTransporterListShowsAddedBanner,
  govukVisuallyHiddenStyleOf,
  journeyFormOf,
  journeyUrl,
  measureReferenceElement,
  openNotificationView,
  openTransporterList,
  openTransporterType,
  reviewCardFor,
  rowFor,
  saveAndExpectTransporterChosen,
  saveTransporterFromList,
  saveAndContinue,
  saveAndReturnToHub,
  searchByPressingEnter,
  signIn,
  signInWithOwnTransporterStore,
  startNotificationAtOrigin,
  values,
  backLink,
  expectDraftReview,
  fillCommercialTransporter,
  fillPrivateTransporter,
  validPrivateTransporter
} from '../../../../../fit/journey.js'
import { copy as checkAnswersCopy } from '../../check-answers/copy/copy.en.js'
import { copy as hubCopy } from '../../hub/copy/copy.en.js'
import { sentenceCasedTransporterName } from '../transporter-add-session.js'
import { copy as sharedCopy } from '../../../../../../../shared/copy.en.js'
import { countriesOriginEntries } from '../../../../../../../services/_capture/fixtures.js'
import { compareLabels } from '../../../../../../../services/countries/country-labels.js'
import { UNITED_KINGDOM } from '../../../../../../../services/countries/index.js'
import {
  APPROVED,
  COMMERCIAL,
  NEW,
  PRIVATE,
  parties
} from '../../../../../../../services/transporters/index.js'
import { copy as sectionCaptionsCopy } from '../../../flow/section-captions/copy/copy.en.js'
import { copy } from '../copy/copy.en.js'
import { TRANSPORTERS_A_PAGE } from '../transporters/page-size.js'
import { config } from '../../../../../../../../../config/config.js'
import {
  addressOverLengthValidations,
  contactOverLengthValidations,
  phoneCharacterValidations
} from './test-support.js'
import { addressSummary } from '../transporters/address-summary.js'

const addressLine1Input = '#addressLine1'
const invalidCountry = 'Invalid country'
const PRIVATE_ADD_SLUG = 'transporters/add/private'
const COMMERCIAL_ADD_SLUG = 'transporters/add/commercial'
const NO_MATCH_TERM = 'no such transporter'
const INVALID_TRANSPORTER_ID = 'invalid-transporter'

const transporterRecords = parties()
const approvedRecord = transporterRecords.find(
  (record) => record.status === APPROVED
)
const newRecord = transporterRecords.find((record) => record.status === NEW)

const govukTagStyleOf = (page, colour) =>
  measureReferenceElement(page, {
    tagName: 'strong',
    className: `govuk-tag govuk-tag--${colour}`,
    properties: ['background-color', 'color']
  })

const transporterRow = (page, name) =>
  page
    .getByRole('row')
    .filter({ has: page.getByRole('cell', { name, exact: true }) })

const viewDetailsLinkOf = (page, name) =>
  transporterRow(page, name).getByRole('link', {
    name: `${copy.transporters.viewDetails} ${name}`,
    exact: true
  })

const rowsOnThePage = (page) =>
  page.getByRole('row').filter({ has: page.getByRole('radio') })

const searchBoxOf = (page) =>
  page.getByLabel(copy.transporters.search.label, { exact: true })

const expectTableUnderSearchBox = (page) =>
  expect(
    page
      .locator('.govuk-grid-row')
      .filter({ has: searchBoxOf(page) })
      .locator(
        'xpath=following-sibling::*[not(@role="status") and not(@aria-live)][1]'
      )
      .and(page.locator('[data-transporter-results]'))
      .locator('> *')
      .filter({ visible: true })
      .first()
      .getByRole('table')
  ).toBeVisible()

const searchButtonOf = (page) =>
  page.getByRole('button', {
    name: copy.transporters.search.button,
    exact: true
  })

const tickAsUnknownTransporter = (radio) =>
  radio.evaluate((input, value) => {
    input.value = value
    input.checked = true
  }, INVALID_TRANSPORTER_ID)

const submitTransporterNotOnTheList = async (page) => {
  await tickAsUnknownTransporter(
    page.getByRole('radio', { name: cannedCommercialTransporter.name })
  )
  await saveAndContinue(page).click()
  await expect(errorSummary(page)).toBeVisible()
}

const searchRowLeftHalfOf = (page) =>
  page
    .locator('div')
    .filter({ has: searchBoxOf(page) })
    .filter({ hasNot: addTransporterOf(page) })
    .first()

const addTransporterOf = (page) =>
  page.getByRole('button', { name: copy.transporters.add })

const DOCUMENT_MARKER = 'the document the list opened in'

const markDocument = (page) =>
  page.evaluate((marker) => {
    window.documentMarker = marker
  }, DOCUMENT_MARKER)

const expectSameDocument = async (page) => {
  expect(await page.evaluate(() => window.documentMarker)).toBe(DOCUMENT_MARKER)
}

const searchTransporters = async (page, term) => {
  await searchBoxOf(page).fill(term)
  await searchButtonOf(page).click()
}

const expectTransporterErrorLinkFocusesUncheckedFirstOption = async (page) => {
  await followErrorLinkToField(
    page,
    copy.transporters.errors.transporterRequired,
    page.locator('input[name="transporter"]').first()
  )
  await expect(page.locator('input[name="transporter"]:checked')).toHaveCount(0)
}

const SOME_TYPED_TRANSPORTER_NAME = 'Some typed transporter name'

const fillsPrivateNameThenCancelsToDashboard = async (page) => {
  await expect(
    page.getByRole('heading', { name: copy.privateTransporterDetails.title })
  ).toBeVisible()
  await page
    .locator('#nameOrOrganisationName')
    .fill(SOME_TYPED_TRANSPORTER_NAME)
  await cancelAndReturnToDashboard(
    page,
    copy.privateTransporterDetails.cancelAndReturnToDashboard
  ).click()

  await expect(page).toHaveURL(BASE)
  await expect(errorSummary(page)).toHaveCount(0)
}

const handTypedTransporter = {
  nameOrOrganisationName: 'Jean Dupont',
  addressLine1: '12 Rue des Fermes',
  townOrCity: 'Amiens',
  postcode: '80000',
  country: 'France',
  phone: '+33 3 22 55 01 44',
  email: 'jean.dupont@example.fr'
}

const addTransporterOfTypeFromList = async (page, transporterType) => {
  await addTransporterOf(page).click()
  await chooseTransporterType(page, transporterType)
}

const expectTamperedCountryRefusedOnTheUnitedKingdom = async (
  page,
  { tamperedValue, errorKey }
) => {
  await fillPrivateTransporter(page)
  await page.locator('#country').evaluate((select, value) => {
    select.add(new Option(value, value))
    select.value = value
  }, tamperedValue)
  await saveAndContinue(page).click()

  const link = errorSummaryLinks(
    page,
    copy.privateTransporterDetails.errors[errorKey]
  )
  await expect(link).toBeVisible()
  await link.click()
  await expect(page.locator('#country')).toBeFocused()
  await expect(page.locator('#country')).toHaveValue(UNITED_KINGDOM)
  await expect(page.locator(addressLine1Input)).toHaveValue(
    validPrivateTransporter.addressLine1
  )
}

const requiredPrivateValidations = [
  ['name or organisation name', 'nameOrOrganisationName', 'nameRequired'],
  ['address line 1', 'addressLine1', 'addressLine1Required'],
  ['town or city', 'townOrCity', 'townOrCityRequired'],
  ['postcode or Zip code', 'postcode', 'postcodeRequired'],
  ['phone number', 'phone', 'phoneRequired'],
  ['email address', 'email', 'emailRequired']
]

const BLANK_PRIVATE_FORM_ERRORS = [
  'nameRequired',
  'addressLine1Required',
  'townOrCityRequired',
  'postcodeRequired',
  'emailRequired',
  'phoneRequired'
]

const offeredPrivateCountries = [
  UNITED_KINGDOM,
  ...countriesOriginEntries().map(({ name }) => name)
].sort(compareLabels)

const formatPrivateValidations = [
  ...addressOverLengthValidations,
  ...contactOverLengthValidations,
  ...phoneCharacterValidations
]

const expectTransporterGuidance = async (page) => {
  await expect(
    page.getByText(copy.transporters.guidance.authorisationLead)
  ).toBeVisible()
  for (const condition of copy.transporters.guidance.authorisationConditions) {
    await expect(page.getByText(condition)).toBeVisible()
  }
  const guidance = page.getByRole('link', {
    name: copy.transporters.guidance.linkText
  })
  await expect(guidance).toHaveAttribute(
    'href',
    copy.transporters.guidance.linkHref
  )
  await expect(guidance).toHaveAttribute('target', '_blank')
  await expect(
    page.getByText(copy.transporters.guidance.daeraValid)
  ).toBeVisible()
  await expect(
    page.getByText(copy.transporters.guidance.euNotValid)
  ).toBeVisible()
}

const expectTransporterTypeOptions = async (page) => {
  const options = page.getByRole('radio')
  await expect(options).toHaveCount(2)
  await expect(options.nth(0)).toHaveValue(PRIVATE)
  await expect(options.nth(1)).toHaveValue(COMMERCIAL)
  await expect(options.nth(0)).not.toBeChecked()
  await expect(options.nth(1)).not.toBeChecked()

  const privateOption = page.getByRole('radio', {
    name: copy.transporterAdd.options.Private.text
  })
  await expect(privateOption).toBeVisible()
  await expect(privateOption).toHaveAccessibleDescription('')

  const commercialOption = page.getByRole('radio', {
    name: copy.transporterAdd.options.Commercial.text
  })
  await expect(commercialOption).toBeVisible()
  await expect(commercialOption).toHaveAccessibleDescription(
    copy.transporterAdd.options.Commercial.hint
  )

  await expect(
    page.getByRole('group', { name: copy.transporterAdd.title })
  ).toHaveAccessibleDescription('')
}

test.describe('transporter list page', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('opens the transporter task on the list, carrying the introduction and the authorisation guidance', async ({
    page
  }) => {
    await openTransporterList(page)

    await expect(page.getByText(copy.transporters.intro)).toBeVisible()
    await expectTransporterGuidance(page)
    await expect(
      page.getByRole('group', { name: copy.transporters.resultsHeading })
    ).toBeVisible()
  })

  test('names the choice once: a heading above the search and the table, with the fieldset carrying the same words for screen readers only', async ({
    page
  }) => {
    await openTransporterList(page)
    const heading = page.getByRole('heading', {
      level: 2,
      name: copy.transporters.resultsHeading
    })
    await expect(heading).toBeVisible()
    const headingBox = await heading.boundingBox()
    const searchBoxBox = await searchBoxOf(page).boundingBox()
    const tableBox = await page.getByRole('table').boundingBox()

    expect(headingBox.y).toBeLessThan(searchBoxBox.y)
    expect(headingBox.y).toBeLessThan(tableBox.y)
    await expectStyle(
      page
        .locator('legend')
        .filter({ hasText: copy.transporters.resultsHeading }),
      await govukVisuallyHiddenStyleOf(page)
    )
  })

  test('lists the transporters the service ships in headed columns, each row showing its address, approval number and type', async ({
    page
  }) => {
    await openTransporterList(page)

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
    await openTransporterList(page)

    for (const record of transporterRecords) {
      await expect(
        transporterRow(page, record.name).getByRole('link', {
          name: `${copy.transporters.viewDetails} ${record.name}`,
          exact: true
        })
      ).toBeVisible()
    }
  })

  test('points an added row’s View details link at that transporter’s address book page, carrying this list with its chosen transporter as the return', async ({
    page
  }) => {
    await signInWithOwnTransporterStore(page)
    await answerTransporterType(page, PRIVATE)
    await fillPrivateTransporter(page)
    await saveAndContinue(page).click()
    const listPath = journeyUrl(page, 'transporters')

    const addedName = validPrivateTransporter.nameOrOrganisationName
    const link = viewDetailsLinkOf(page, addedName)

    const href = await link.getAttribute('href')
    const detailsUrl = new URL(href)
    expect(detailsUrl.origin).toBe(
      new URL(config.get('tradeImportsInsFrontend.baseUrl')).origin
    )
    expect(detailsUrl.pathname).toMatch(/^\/address-book\/transporter\/[^/]+$/)
    const chosenId = await transporterRow(page, addedName)
      .getByRole('radio')
      .inputValue()
    expect(detailsUrl.searchParams.get('return')).toBe(
      `${listPath}?selected=${chosenId}&from=overview`
    )
  })

  test('tags an approved transporter green and a newly added one magenta', async ({
    page
  }) => {
    await openTransporterList(page)

    await expectStyle(
      transporterRow(page, approvedRecord.name).getByText(
        copy.transporters.statuses.Approved,
        { exact: true }
      ),
      await govukTagStyleOf(page, 'green')
    )
    await expectStyle(
      transporterRow(page, newRecord.name).getByText(
        copy.transporters.statuses.New,
        { exact: true }
      ),
      await govukTagStyleOf(page, 'magenta')
    )
  })

  test('does not ask the transporter type before the list', async ({
    page
  }) => {
    await openTransporterList(page)

    await expect(
      page.getByRole('heading', { name: copy.transporterAdd.title })
    ).toHaveCount(0)
  })
})

test.describe('picking a transporter on the list', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('picking a commercial transporter keeps it checked when the list is reopened', async ({
    page
  }) => {
    await saveTransporterFromList(page, cannedCommercialTransporter)
  })

  test('picking a private transporter keeps it checked when the list is reopened and prefills the private add form', async ({
    page
  }) => {
    await saveTransporterFromList(page, cannedPrivateTransporter)

    await page.goto(journeyUrl(page, PRIVATE_ADD_SLUG))
    await expect(
      page.getByLabel(
        copy.privateTransporterDetails.fields.nameOrOrganisationName
      )
    ).toHaveValue(cannedPrivateTransporter.name)
    await expect(
      page.getByLabel(copy.privateTransporterDetails.fields.townOrCity)
    ).toHaveValue(cannedPrivateTransporter.address.townOrCity)
  })

  test('saving a different transporter over the saved one reopens the list with the new one checked', async ({
    page
  }) => {
    await saveTransporterFromList(page, cannedCommercialTransporter)

    await page
      .getByRole('radio', { name: cannedPrivateTransporter.name })
      .check()
    await saveAndExpectTransporterChosen(page, cannedPrivateTransporter)

    await expect(
      page.getByRole('radio', { name: cannedCommercialTransporter.name })
    ).not.toBeChecked()
  })

  test('leaves only the private transporter on the review when a private one is chosen after a commercial one', async ({
    page
  }) => {
    await saveTransporterFromList(page, cannedCommercialTransporter)
    await page
      .getByRole('radio', { name: cannedPrivateTransporter.name })
      .check()
    await saveAndExpectTransporterChosen(page, cannedPrivateTransporter)

    await openNotificationView(page)

    const transportCard = reviewCardFor(
      page,
      checkAnswersCopy.cards.transportDetails
    )
    await expect(transportCard).toContainText(cannedPrivateTransporter.name)
    await expect(transportCard).not.toContainText(
      cannedCommercialTransporter.name
    )
  })

  test('a transporter the trader added is on the list, checked, and saving the list again leaves it alone', async ({
    page
  }) => {
    await answerTransporterType(page, PRIVATE)
    await fillPrivateTransporter(page, handTypedTransporter)
    await saveAndContinue(page).click()

    await expect(
      page.getByRole('heading', { name: copy.transporters.title })
    ).toBeVisible()
    await expect(
      page.getByRole('radio', {
        name: handTypedTransporter.nameOrOrganisationName
      })
    ).toBeChecked()
    await saveAndReturnToHub(page).click()

    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()
    await expect(errorSummary(page)).toHaveCount(0)

    await page.goto(journeyUrl(page, PRIVATE_ADD_SLUG))
    await expect(
      page.getByLabel(
        copy.privateTransporterDetails.fields.nameOrOrganisationName
      )
    ).toHaveValue(handTypedTransporter.nameOrOrganisationName)
  })

  test('transporter validation: out-of-list value links to and focuses the cleared group', async ({
    page
  }) => {
    await openTransporterList(page)
    await submitTransporterNotOnTheList(page)

    await expectTransporterErrorLinkFocusesUncheckedFirstOption(page)
  })

  test('transporter validation: continuing with nothing chosen shows the message in the summary and inline, and the summary link focuses the first option', async ({
    page
  }) => {
    await openTransporterList(page)
    await saveAndContinue(page).click()

    await expect(
      page.getByRole('group').filter({ has: page.getByRole('radio') })
    ).toHaveAccessibleDescription(
      `Error: ${copy.transporters.errors.transporterRequired}`
    )
    await expectTransporterErrorLinkFocusesUncheckedFirstOption(page)
  })
})

test.describe('a View details link on a list opened from the review', () => {
  test('carries the trail on the return it carries', async ({ page }) => {
    await signInWithOwnTransporterStore(page)
    await answerTransporterType(page, PRIVATE)
    await fillPrivateTransporter(page)
    await saveAndContinue(page).click()

    const listUrlFromReview = `${journeyUrl(page, 'transporters')}?from=notification-view`
    await page.goto(listUrlFromReview)

    const addedName = validPrivateTransporter.nameOrOrganisationName
    const link = viewDetailsLinkOf(page, addedName)
    const href = await link.getAttribute('href')

    const chosenId = await transporterRow(page, addedName)
      .getByRole('radio')
      .inputValue()
    expect(new URL(href).searchParams.get('return')).toBe(
      `${journeyUrl(page, 'transporters')}?selected=${chosenId}&from=notification-view`
    )
  })
})

test.describe('the transporter search box', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('is a box hinted with what it matches, joined flush to its one search button, filling the left half of the search row', async ({
    page
  }) => {
    await openTransporterList(page)

    await expectSearchBoxJoinedToItsButton(page, {
      search: copy.transporters.search,
      expectedWidth: await contentWidthOf(searchRowLeftHalfOf(page))
    })
  })
})

test.describe('filtering the transporter list as the trader types', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('narrows the rows with no new page, keeps focus in the box and bolds the matching letters', async ({
    page
  }) => {
    await openTransporterList(page)
    const listUrl = page.url()
    await markDocument(page)
    const searchBox = searchBoxOf(page)

    await searchBox.click()
    await searchBox.pressSequentially('garcia')

    await expect(rowsOnThePage(page)).toHaveCount(1)
    await expect(
      transporterRow(page, cannedCommercialTransporter.name)
    ).toHaveCount(1)
    await expect(
      transporterRow(page, cannedCommercialTransporter.name).locator('strong', {
        hasText: 'García'
      })
    ).toHaveText('García')
    await expect(searchBox).toBeFocused()
    expect(page.url()).toBe(listUrl)
    await expectSameDocument(page)
  })

  test('a filtered list has no serious or critical axe violations', async ({
    page
  }) => {
    await openTransporterList(page)

    await searchBoxOf(page).fill(cannedPrivateTransporter.name)

    await expectNoSeriousOrCriticalViolations(page, 'Filtered transporter list')
  })

  test('announces how many transporters are shown', async ({ page }) => {
    await openTransporterList(page)

    await searchBoxOf(page).fill(cannedPrivateTransporter.name)

    await expect(page.getByRole('status')).toHaveText(
      copy.transporters.resultsCount(1, 1)
    )
  })

  test('narrows to a status when its word is typed', async ({ page }) => {
    await openTransporterList(page)

    await searchBoxOf(page).fill(copy.transporters.statuses[NEW])

    await expect(transporterRow(page, newRecord.name)).toHaveCount(1)
    await expect(transporterRow(page, approvedRecord.name)).toHaveCount(0)
  })

  test('shows a transporter the previous term left off when a different term is typed after the search button is pressed', async ({
    page
  }) => {
    await openTransporterList(page)
    const urlBefore = page.url()
    const searchBox = searchBoxOf(page)
    await searchBox.fill(cannedCommercialTransporter.name)
    await searchButtonOf(page).click()
    expect(page.url()).toBe(urlBefore)

    await searchBox.fill(cannedPrivateTransporter.name)

    await expect(
      transporterRow(page, cannedPrivateTransporter.name)
    ).toHaveCount(1)
    await expect(
      transporterRow(page, cannedCommercialTransporter.name)
    ).toHaveCount(0)
  })

  test('keeps the list narrowed to the term typed before a refused save', async ({
    page
  }) => {
    await openTransporterList(page)
    await searchBoxOf(page).fill('garcia')
    await submitTransporterNotOnTheList(page)

    await expect(
      page.getByRole('radio', { name: cannedCommercialTransporter.name })
    ).toBeVisible()
    await expect(
      page.getByRole('radio', { name: cannedPrivateTransporter.name })
    ).toHaveCount(0)
  })

  test('says so in place of the table when nothing matches', async ({
    page
  }) => {
    await openTransporterList(page)

    await searchBoxOf(page).fill(NO_MATCH_TERM)

    await expect(
      page.getByText(copy.transporters.noMatches).first()
    ).toBeVisible()
    await expect(page.getByRole('status')).toHaveText(
      copy.transporters.noMatches
    )
    await expect(page.getByRole('table')).toBeHidden()
  })

  test('a list with no matches has no serious or critical axe violations', async ({
    page
  }) => {
    await openTransporterList(page)

    await searchBoxOf(page).fill(NO_MATCH_TERM)

    await expectNoSeriousOrCriticalViolations(
      page,
      'Transporter list, no match'
    )
  })

  test('saves the transporter ticked before a search left it off the list', async ({
    page
  }) => {
    await openTransporterList(page)
    await page
      .getByRole('radio', { name: cannedCommercialTransporter.name })
      .check()

    await searchBoxOf(page).fill(cannedPrivateTransporter.name)
    await expect(
      transporterRow(page, cannedCommercialTransporter.name)
    ).toHaveCount(0)
    await saveAndExpectTransporterChosen(page, cannedCommercialTransporter)
  })
})

const ADDED_TRANSPORTER_NAMES = [
  'Zeta Haulage 1',
  'Zeta Haulage 2',
  'Zeta Haulage 3'
]
const MATCHES_EVERY_TRANSPORTER = 'e'

const nextPageLinkOf = (page) =>
  page.getByRole('link', {
    name: new RegExp(`^${copy.transporters.pagination.next}`)
  })

const previousPageLinkOf = (page) =>
  page.getByRole('link', {
    name: new RegExp(`^${copy.transporters.pagination.previous}`)
  })

const signInWithTransportersPastOnePage = async (page) => {
  await signInWithOwnTransporterStore(page)
  await answerTransporterType(page, PRIVATE)
  for (const [index, name] of ADDED_TRANSPORTER_NAMES.entries()) {
    if (index > 0) {
      await addTransporterOfTypeFromList(page, PRIVATE)
    }
    await fillPrivateTransporter(page, {
      ...validPrivateTransporter,
      nameOrOrganisationName: name
    })
    await saveAndContinue(page).click()
  }
}

test.describe('paging the transporter list', () => {
  test.beforeEach(async ({ page }) => {
    await signInWithTransportersPastOnePage(page)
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

    await previousPageLinkOf(page).click()

    await expect(rowsOnThePage(page)).toHaveCount(TRANSPORTERS_A_PAGE)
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

  test('searches every page and pages the matches from the first page', async ({
    page
  }) => {
    await nextPageLinkOf(page).click()
    await expect(previousPageLinkOf(page)).toBeVisible()

    await searchBoxOf(page).fill(MATCHES_EVERY_TRANSPORTER)

    await expect(previousPageLinkOf(page)).toHaveCount(0)
    await expect(rowsOnThePage(page)).toHaveCount(TRANSPORTERS_A_PAGE)
    await expect(nextPageLinkOf(page)).toHaveAttribute('href', /search=e(&|$)/)
  })

  test('saves the transporter ticked on one page after moving to another', async ({
    page
  }) => {
    await page
      .getByRole('radio', { name: cannedCommercialTransporter.name })
      .check()

    await nextPageLinkOf(page).click()
    await expect(nextPageLinkOf(page)).toHaveCount(0)
    await saveAndExpectTransporterChosen(page, cannedCommercialTransporter)
  })

  test('opens on the page holding the saved transporter, with its radio checked', async ({
    page
  }) => {
    await nextPageLinkOf(page).click()
    await expect(previousPageLinkOf(page)).toBeVisible()
    const rowOnSecondPage = rowsOnThePage(page).first()
    const chosenName = (
      await rowOnSecondPage.getByRole('cell').nth(1).textContent()
    ).trim()
    await rowOnSecondPage.getByRole('radio').check()

    await saveAndExpectTransporterChosen(page, { name: chosenName })

    await expect(previousPageLinkOf(page)).toBeVisible()
    await expect(page.getByRole('radio', { name: chosenName })).toBeChecked()
  })

  test('follows the search box directly with the table on every page and after a search, with a transporter saved', async ({
    page
  }) => {
    await page
      .getByRole('radio', { name: cannedCommercialTransporter.name })
      .check()
    await saveAndExpectTransporterChosen(page, cannedCommercialTransporter)
    await expectTableUnderSearchBox(page)

    await nextPageLinkOf(page).click()
    await expect(previousPageLinkOf(page)).toBeVisible()
    await expectTableUnderSearchBox(page)

    await searchBoxOf(page).fill(MATCHES_EVERY_TRANSPORTER)
    await expect(previousPageLinkOf(page)).toHaveCount(0)
    await expectTableUnderSearchBox(page)
  })

  test('hands View details a return to this page of the list with the saved transporter chosen', async ({
    page
  }) => {
    const savedTransporterId = await page
      .getByRole('radio', { name: cannedCommercialTransporter.name })
      .inputValue()
    await page
      .getByRole('radio', { name: cannedCommercialTransporter.name })
      .check()
    await saveAndExpectTransporterChosen(page, cannedCommercialTransporter)

    await nextPageLinkOf(page).click()
    await expect(previousPageLinkOf(page)).toBeVisible()

    const href = await rowsOnThePage(page)
      .first()
      .getByRole('link', {
        name: new RegExp(`^${copy.transporters.viewDetails}`)
      })
      .getAttribute('href')

    const returnUrl = new URL(
      new URL(href, 'http://localhost').searchParams.get('return'),
      'http://localhost'
    )
    expect(returnUrl.searchParams.get('page')).toBe('2')
    expect(returnUrl.searchParams.get('selected')).toBe(savedTransporterId)
  })

  test('has no serious or critical axe violations with the paging links shown', async ({
    page
  }) => {
    await expect(nextPageLinkOf(page)).toBeVisible()

    await expectNoSeriousOrCriticalViolations(page, 'Paged transporter list')
  })
})

test.describe('the transporters/select address', () => {
  test('shows the standard page not found with status 404', async ({
    page
  }) => {
    await signIn(page)
    await startNotificationAtOrigin(page)

    await expectPageNotFoundAt(page, journeyUrl(page, 'transporters/select'))
  })
})

test.describe('paging the transporter list without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test.beforeEach(async ({ page }) => {
    await signInWithTransportersPastOnePage(page)
  })

  test('moves to the next page on the server, keeping the search term in its links', async ({
    page
  }) => {
    await searchTransporters(page, MATCHES_EVERY_TRANSPORTER)
    await expect(nextPageLinkOf(page)).toHaveAttribute('href', /search=e(&|$)/)

    await nextPageLinkOf(page).click()

    await expect(page).toHaveURL(/page=2/)
    await expect(searchBoxOf(page)).toHaveValue(MATCHES_EVERY_TRANSPORTER)
    await expect(previousPageLinkOf(page)).toBeVisible()
  })

  test('starts a search at its first page', async ({ page }) => {
    await nextPageLinkOf(page).click()
    await expect(previousPageLinkOf(page)).toBeVisible()

    await searchTransporters(page, MATCHES_EVERY_TRANSPORTER)

    await expect(previousPageLinkOf(page)).toHaveCount(0)
    await expect(rowsOnThePage(page)).toHaveCount(TRANSPORTERS_A_PAGE)
  })

  test('saves the transporter held as chosen after moving to the next page', async ({
    page
  }) => {
    await page
      .getByRole('radio', { name: cannedCommercialTransporter.name })
      .check()
    await searchTransporters(page, MATCHES_EVERY_TRANSPORTER)
    await nextPageLinkOf(page).click()

    await saveAndExpectTransporterChosen(page, cannedCommercialTransporter)
  })
})

test.describe('searching the transporter list without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('narrows the list on the server when Enter is pressed in the box', async ({
    page
  }) => {
    await openTransporterList(page)

    await searchByPressingEnter(page, {
      search: copy.transporters.search,
      term: cannedPrivateTransporter.name
    })

    await expect(
      transporterRow(page, cannedPrivateTransporter.name)
    ).toHaveCount(1)
    await expect(
      transporterRow(page, cannedCommercialTransporter.name)
    ).toHaveCount(0)
  })

  test('searching by name leaves only the matching transporter on the list', async ({
    page
  }) => {
    await openTransporterList(page)
    await searchTransporters(page, cannedPrivateTransporter.name)

    await expect(
      transporterRow(page, cannedPrivateTransporter.name)
    ).toHaveCount(1)
    await expect(
      transporterRow(page, cannedCommercialTransporter.name)
    ).toHaveCount(0)
  })

  test('searching by approval number finds the transporter it belongs to', async ({
    page
  }) => {
    await openTransporterList(page)
    await searchTransporters(page, cannedCommercialTransporter.approvalNumber)

    await expect(
      transporterRow(page, cannedCommercialTransporter.name)
    ).toHaveCount(1)
    await expect(
      transporterRow(page, cannedPrivateTransporter.name)
    ).toHaveCount(0)
  })

  test('searching by address finds the transporter at it', async ({ page }) => {
    await openTransporterList(page)
    await searchTransporters(page, cannedPrivateTransporter.address.postcode)

    await expect(
      transporterRow(page, cannedPrivateTransporter.name)
    ).toHaveCount(1)
    await expect(
      transporterRow(page, cannedCommercialTransporter.name)
    ).toHaveCount(0)
  })

  test('keeps the term in the box and stays on the list', async ({ page }) => {
    await openTransporterList(page)
    await searchTransporters(page, cannedPrivateTransporter.name)

    await expect(searchBoxOf(page)).toHaveValue(cannedPrivateTransporter.name)
    await expect(
      page.getByRole('heading', { name: copy.transporters.title })
    ).toBeVisible()
    await expect(errorSummary(page)).toHaveCount(0)
  })

  test('says so when nothing matches, rather than showing an empty table', async ({
    page
  }) => {
    await openTransporterList(page)
    await searchTransporters(page, NO_MATCH_TERM)

    await expect(page.getByText(copy.transporters.noMatches)).toBeVisible()
    await expect(page.getByRole('table')).toBeHidden()
  })

  test('picks a transporter found by the search and saves it, landing on the overview with that transporter chosen', async ({
    page
  }) => {
    await openTransporterList(page)
    await searchTransporters(page, cannedCommercialTransporter.name)
    await page
      .getByRole('radio', { name: cannedCommercialTransporter.name })
      .check()
    await saveAndExpectTransporterChosen(page, cannedCommercialTransporter)
  })
})

test.describe('Add a transporter beside the search', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('comes before the table and shares the search row, right-aligned', async ({
    page
  }) => {
    await openTransporterList(page)
    const searchGroup = searchBoxOf(page).locator(FORM_GROUP_ANCESTOR_XPATH)
    const addBox = await addTransporterOf(page).boundingBox()
    const searchGroupBox = await searchGroup.boundingBox()
    const tableBox = await page.getByRole('table').boundingBox()
    const formBox = await journeyFormOf(page).boundingBox()

    expect(addBox.y).toBeGreaterThanOrEqual(searchGroupBox.y)
    expect(addBox.y).toBeLessThan(searchGroupBox.y + searchGroupBox.height)
    expect(addBox.y + addBox.height).toBeLessThan(tableBox.y)
    expect(addBox.x + addBox.width).toBeCloseTo(formBox.x + formBox.width, 0)
  })

  test('sits below the search box on a phone', async ({ page }) => {
    await page.setViewportSize(PHONE_VIEWPORT)
    await openTransporterList(page)
    const searchGroupBox = await searchBoxOf(page)
      .locator(FORM_GROUP_ANCESTOR_XPATH)
      .boundingBox()
    const addBox = await addTransporterOf(page).boundingBox()

    expect(addBox.y).toBeGreaterThanOrEqual(
      searchGroupBox.y + searchGroupBox.height
    )
  })

  test('is reached by Tab after the search box and its button, before the first transporter', async ({
    page
  }) => {
    await openTransporterList(page)

    await searchBoxOf(page).focus()
    await page.keyboard.press('Tab')
    await expect(searchButtonOf(page)).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(addTransporterOf(page)).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('radio').first()).toBeFocused()
  })
})

test.describe('adding a transporter that is not on the list', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('reaches the type question from the list, not before it, with neither type chosen', async ({
    page
  }) => {
    await openTransporterType(page)

    await expect(page).toHaveURL(/\/transporters\/add\?from=overview$/)
    await expectTransporterTypeOptions(page)
    await expectPageEndsWithPrimaryAlone(
      page,
      copy.transporterAdd.continueButton
    )
  })

  test('adding a private transporter after saving private and commercial ones opens a blank form with country on the United Kingdom', async ({
    page
  }) => {
    const fields = copy.privateTransporterDetails.fields
    await answerTransporterType(page, PRIVATE)
    await fillPrivateTransporter(page, handTypedTransporter)
    await saveAndContinue(page).click()
    await addTransporterOfTypeFromList(page, COMMERCIAL)
    await fillCommercialTransporter(page)
    await saveAndContinue(page).click()
    await addTransporterOfTypeFromList(page, PRIVATE)

    for (const label of [
      fields.nameOrOrganisationName,
      fields.addressLine1,
      fields.addressLine2,
      fields.townOrCity,
      fields.county,
      fields.postcode,
      fields.phone,
      fields.email
    ]) {
      await expect(page.getByLabel(label)).toHaveValue('')
    }
    await expect(page.getByLabel(fields.country)).toHaveValue(UNITED_KINGDOM)
  })

  test('heads the type question with the choice it asks for, under the new-transporter caption, and warns the trader to check the list for duplicates', async ({
    page
  }) => {
    await openTransporterType(page)

    await expectCaptionAboveHeading(page, {
      captionText: sectionCaptionsCopy.sections.newTransporter,
      headingName: copy.transporterAdd.title
    })
    await expect(page.getByText(copy.transporterAdd.warning)).toBeVisible()
    await expectStyle(
      page.locator('legend').filter({ hasText: copy.transporterAdd.title }),
      await govukVisuallyHiddenStyleOf(page)
    )
  })

  test('heads the private form as an addition, titles the browser tab to match, under the same caption', async ({
    page
  }) => {
    await answerTransporterType(page, PRIVATE)

    await expectCaptionAboveHeading(page, {
      captionText: sectionCaptionsCopy.sections.newTransporter,
      headingName: copy.privateTransporterDetails.title
    })
    await expect(page).toHaveTitle(
      `${copy.privateTransporterDetails.title} - Import notification service - GOV.UK`
    )
  })

  test('the type question goes back to the list', async ({ page }) => {
    await openTransporterType(page)
    await backLink(page).click()

    await expect(
      page.getByRole('heading', { name: copy.transporters.title })
    ).toBeVisible()
  })

  test('the add route carries the trail on its back link', async ({ page }) => {
    await openTransporterList(page)
    await page.goto(
      `${journeyUrl(page, 'transporters')}?from=notification-view`
    )
    await addTransporterOf(page).click()

    await expect(page).toHaveURL(
      /\/transporters\/add\?from=(?:[^#]*%2C)?notification-view$/
    )
    await expect(backLink(page)).toHaveAttribute(
      'href',
      /\/transporters\?from=(?:[^#]*%2C)?notification-view$/
    )
  })
})

test.describe('choosing the type of a transporter that is not on the list', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('opening the private form before a type is chosen lands on the type question', async ({
    page
  }) => {
    await openTransporterList(page)
    await page.goto(journeyUrl(page, PRIVATE_ADD_SLUG))

    await expect(
      page.getByRole('heading', { name: copy.transporterAdd.title })
    ).toBeVisible()
  })

  test('opening the commercial form with the private type chosen lands on the type question', async ({
    page
  }) => {
    await answerTransporterType(page, PRIVATE)
    await page.goto(journeyUrl(page, COMMERCIAL_ADD_SLUG))

    await expect(
      page.getByRole('heading', { name: copy.transporterAdd.title })
    ).toBeVisible()
  })

  test('transporter type validation: out-of-list value links to and focuses the cleared group', async ({
    page
  }) => {
    await openTransporterType(page)
    await page
      .getByRole('radio', { name: copy.transporterAdd.options.Commercial.text })
      .evaluate((radio) => {
        radio.value = 'Invalid transporter type'
        radio.checked = true
      })
    await continueTransporterType(page).click()

    const link = errorSummaryLinks(
      page,
      copy.transporterAdd.errors.transporterTypeRequired
    )
    await expect(link).toBeVisible()
    await link.click()
    await expect(
      page.locator('input[name="transporterType"]').first()
    ).toBeFocused()
    await expect(
      page.locator('input[name="transporterType"]:checked')
    ).toHaveCount(0)
  })

  test('transporter type validation: continuing with nothing chosen shows the message in the summary and inline, and the summary link focuses the first option', async ({
    page
  }) => {
    await openTransporterType(page)
    await continueTransporterType(page).click()

    const link = errorSummaryLinks(
      page,
      copy.transporterAdd.errors.transporterTypeRequired
    )
    await expect(link).toBeVisible()
    await expect(
      page.getByRole('group').filter({ has: page.getByRole('radio') })
    ).toHaveAccessibleDescription(
      `Error: ${copy.transporterAdd.errors.transporterTypeRequired}`
    )
    await link.click()
    await expect(
      page.locator('input[name="transporterType"]').first()
    ).toBeFocused()
  })

  test('private branch routes to its details page and persists on back', async ({
    page
  }) => {
    await answerTransporterType(page, PRIVATE)

    await expect(page).toHaveURL(/\/transporters\/add\/private\?from=overview$/)
    await backLink(page).click()
    await expect(
      page.getByRole('radio', {
        name: copy.transporterAdd.options.Private.text
      })
    ).toBeChecked()
  })

  test('commercial branch routes to the add-commercial form', async ({
    page
  }) => {
    await answerTransporterType(page, COMMERCIAL)

    await expect(page).toHaveURL(
      /\/transporters\/add\/commercial\?from=overview$/
    )
  })

  test('an added transporter is listed with its address, type and New status and can be picked', async ({
    page
  }, testInfo) => {
    const reusedTransporter = {
      ...handTypedTransporter,
      nameOrOrganisationName: `Dupont Transport SARL ${testInfo.retry}`
    }
    await answerTransporterType(page, PRIVATE)
    await fillPrivateTransporter(page, reusedTransporter)
    await saveAndContinue(page).click()

    const row = transporterRow(page, reusedTransporter.nameOrOrganisationName)
    await expect(row).toHaveCount(1)
    await expect(row.getByRole('cell').nth(2)).toHaveText(
      addressSummary({
        addressLine1: reusedTransporter.addressLine1,
        townOrCity: reusedTransporter.townOrCity,
        postcode: reusedTransporter.postcode,
        country: reusedTransporter.country
      })
    )
    await expect(row.getByRole('cell').nth(4)).toHaveText(
      copy.transporters.types[PRIVATE]
    )
    await expect(row.getByRole('cell').nth(5)).toHaveText(
      copy.transporters.statuses[NEW]
    )

    await row.getByRole('radio').check()
    await saveAndReturnToHub(page).click()
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()

    await page.goto(journeyUrl(page, PRIVATE_ADD_SLUG))
    await expect(
      page.getByLabel(
        copy.privateTransporterDetails.fields.nameOrOrganisationName
      )
    ).toHaveValue(reusedTransporter.nameOrOrganisationName)
    await expect(
      page.getByLabel(copy.privateTransporterDetails.fields.townOrCity)
    ).toHaveValue(reusedTransporter.townOrCity)
    await expect(
      page.getByLabel(copy.privateTransporterDetails.fields.email)
    ).toHaveValue(reusedTransporter.email)
  })
})

test.describe('private transporter rendering', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('private transporter page opens on the name or organisation name field, directly under its heading, and labels every field', async ({
    page
  }) => {
    await answerTransporterType(page, PRIVATE)

    await expect(page.locator('h1 + form')).toBeVisible()
    await expect(
      page.locator('h1 + form :is(input:not([type="hidden"]), select)').first()
    ).toHaveAttribute('id', 'nameOrOrganisationName')
    for (const label of Object.values(copy.privateTransporterDetails.fields)) {
      await expect(page.getByLabel(label)).toBeVisible()
    }
  })

  test('private transporter country select opens on the United Kingdom and offers every country in alphabetical order', async ({
    page
  }) => {
    await answerTransporterType(page, PRIVATE)

    await expect(page.locator('#country option')).toHaveText(
      offeredPrivateCountries
    )
    await expect(page.locator('#country')).toHaveValue(UNITED_KINGDOM)
  })

  test('private transporter phone number hints the international dialling code', async ({
    page
  }) => {
    await answerTransporterType(page, PRIVATE)

    await expect(
      page.getByLabel(copy.privateTransporterDetails.fields.phone)
    ).toHaveAccessibleDescription(copy.privateTransporterDetails.phoneHint)
  })

  test('private transporter page heads the contact details after the address, email first', async ({
    page
  }) => {
    await answerTransporterType(page, PRIVATE)

    await expect(
      page.getByRole('heading', {
        name: copy.privateTransporterDetails.contactHeading
      })
    ).toBeVisible()
    const orderedIds = await page
      .locator('form #country, form h2, form #email, form #phone')
      .evaluateAll((nodes) =>
        nodes.map((node) => node.id || node.tagName.toLowerCase())
      )
    expect(orderedIds).toEqual(['country', 'h2', 'email', 'phone'])
  })

  test('saving a wholly blank private transporter form keeps the trader on it, naming every required field in order', async ({
    page
  }) => {
    await answerTransporterType(page, PRIVATE)
    await saveAndContinue(page).click()

    await expect(
      page.getByRole('heading', { name: sharedCopy.errorSummary.title })
    ).toBeVisible()
    await expect(errorSummaryLinks(page)).toHaveText(
      BLANK_PRIVATE_FORM_ERRORS.map(
        (error) => copy.privateTransporterDetails.errors[error]
      )
    )
  })

  test('private transporter page ends with exactly the primary and the cancel, offering no overview return control', async ({
    page
  }) => {
    await answerTransporterType(page, PRIVATE)

    await expectPageEndsWithPrimaryAndCancel(
      page,
      copy.privateTransporterDetails.cancelAndReturnToDashboard
    )
  })
})

test.describe('private transporter required validations', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  for (const [name, field, error] of requiredPrivateValidations) {
    test(`private transporter validation: empty ${name} links to and focuses the preserved field`, async ({
      page
    }) => {
      await answerTransporterType(page, PRIVATE)
      await fillPrivateTransporter(page)
      await page.locator(`#${field}`).fill('')
      await saveAndContinue(page).click()

      await followErrorLinkToField(
        page,
        copy.privateTransporterDetails.errors[error],
        field
      )
      await expect(page.locator(`#${field}`)).toHaveValue('')
      await expect(page.locator(addressLine1Input)).toHaveValue(
        field === 'addressLine1' ? '' : validPrivateTransporter.addressLine1
      )
    })
  }
})

test.describe('private transporter format validations', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  for (const [name, field, invalid, error] of formatPrivateValidations) {
    test(`private transporter validation: ${name} links to and focuses the preserved value`, async ({
      page
    }) => {
      await answerTransporterType(page, PRIVATE)
      await fillPrivateTransporter(page, {
        ...validPrivateTransporter,
        [field]: invalid
      })
      await saveAndContinue(page).click()

      await followErrorLinkToField(
        page,
        copy.privateTransporterDetails.errors[error],
        field
      )
      await expect(page.locator(`#${field}`)).toHaveValue(invalid)
      await expect(page.locator(addressLine1Input)).toHaveValue(
        field === 'addressLine1'
          ? invalid
          : validPrivateTransporter.addressLine1
      )
    })
  }

  test('private transporter validation: out-of-list country is refused, focuses the select reopened on the United Kingdom, and preserves other values', async ({
    page
  }) => {
    await answerTransporterType(page, PRIVATE)
    await expectTamperedCountryRefusedOnTheUnitedKingdom(page, {
      tamperedValue: invalidCountry,
      errorKey: 'countryFromList'
    })
  })

  test('private transporter validation: a blank country tampered onto the select is refused and reopens on the United Kingdom', async ({
    page
  }) => {
    await answerTransporterType(page, PRIVATE)
    await expectTamperedCountryRefusedOnTheUnitedKingdom(page, {
      tamperedValue: '',
      errorKey: 'countryRequired'
    })
  })
})

test.describe('private transporter persistence', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('saves and persists a complete private transporter record', async ({
    page
  }) => {
    await answerTransporterType(page, PRIVATE)
    const transporter = values.privateTransporter
    const fields = {
      nameOrOrganisationName: transporter.name,
      ...transporter.address
    }
    await fillPrivateTransporter(page, fields)
    await saveAndContinue(page).click()
    await expect(
      page.getByRole('heading', { name: copy.transporters.title })
    ).toBeVisible()
    await saveAndReturnToHub(page).click()
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()

    await openNotificationView(page)
    await expect(
      rowFor(page, checkAnswersCopy.rows.country).getByRole('definition')
    ).toHaveText(transporter.address.country)

    await page.goto(journeyUrl(page, PRIVATE_ADD_SLUG))
    await expect(
      page.getByLabel(
        copy.privateTransporterDetails.fields.nameOrOrganisationName
      )
    ).toHaveValue(transporter.name)
    await expect(
      page.getByLabel(copy.privateTransporterDetails.fields.country)
    ).toHaveValue(transporter.address.country)
    await expect(
      page.getByLabel(copy.privateTransporterDetails.fields.email)
    ).toHaveValue(transporter.address.email)
  })
})

test.describe('saving an added transporter', () => {
  test('lands on the transporter list opened from the review, whose Back link opens the review', async ({
    page
  }) => {
    await signInWithOwnTransporterStore(page)
    await openTransporterList(page)
    await page.goto(
      `${journeyUrl(page, 'transporters')}?from=notification-view`
    )
    await addTransporterOfTypeFromList(page, PRIVATE)
    await fillPrivateTransporter(page, handTypedTransporter)
    await saveAndContinue(page).click()

    await expectTransporterListShowsAddedBanner(
      page,
      sentenceCasedTransporterName(handTypedTransporter.nameOrOrganisationName)
    )
    await expect(backLink(page)).toHaveAttribute(
      'href',
      /\/notifications\/[^/]+\/notification-view$/
    )
    await backLink(page).click()
    await expectDraftReview(page)
  })

  test('lands on the transporter list with the new transporter first and checked, under the named success banner', async ({
    page
  }) => {
    await signInWithOwnTransporterStore(page)
    await answerTransporterType(page, PRIVATE)
    await fillPrivateTransporter(page, handTypedTransporter)
    await saveAndContinue(page).click()

    await expectAddedTransporterFirstAndChosen(page, {
      name: sentenceCasedTransporterName(
        handTypedTransporter.nameOrOrganisationName
      ),
      cellText: handTypedTransporter.nameOrOrganisationName
    })
  })

  test('reloading the list afterwards shows the same rows with no banner', async ({
    page
  }) => {
    await signInWithOwnTransporterStore(page)
    await answerTransporterType(page, PRIVATE)
    await fillPrivateTransporter(page, handTypedTransporter)
    await saveAndContinue(page).click()

    await expect(
      page.getByText(copy.transporters.addedBanner.title)
    ).toBeVisible()
    const listedRows = await rowsOnThePage(page).allTextContents()

    await page.reload()

    await expect(
      page.getByText(copy.transporters.addedBanner.title)
    ).toHaveCount(0)
    await expect(rowsOnThePage(page)).toHaveText(listedRows)
    await expect(
      page.getByRole('radio', {
        name: handTypedTransporter.nameOrOrganisationName
      })
    ).toBeChecked()
  })
})

test.describe('cancelling an add form', () => {
  test('keeping the stored type: leaves the chosen transporter alone and returns to the dashboard with no error', async ({
    page
  }) => {
    await signInWithOwnTransporterStore(page)
    await saveTransporterFromList(page, cannedPrivateTransporter)

    const transporterListUrl = journeyUrl(page, 'transporters')
    await page.goto(journeyUrl(page, PRIVATE_ADD_SLUG))
    await fillsPrivateNameThenCancelsToDashboard(page)

    await page.goto(transporterListUrl)
    await expect(
      page.getByRole('radio', { name: cannedPrivateTransporter.name })
    ).toBeChecked()
    await expect(
      page.getByRole('radio', {
        name: SOME_TYPED_TRANSPORTER_NAME,
        exact: true
      })
    ).toHaveCount(0)
  })

  test('changing the type on the way in and cancelling leaves the previously chosen transporter selected and the transport task complete', async ({
    page
  }) => {
    const transportTaskRow = () =>
      page.getByRole('listitem').filter({
        has: page.getByText(hubCopy.rows.transporter.title, { exact: true })
      })

    await signInWithOwnTransporterStore(page)
    await openTransporterList(page)
    await page
      .getByRole('radio', { name: cannedCommercialTransporter.name })
      .check()
    await saveAndReturnToHub(page).click()
    await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()
    await expect(transportTaskRow()).toContainText(hubCopy.statuses.complete)

    const transporterListUrl = journeyUrl(page, 'transporters')
    const hubUrl = journeyUrl(page)
    await page.goto(journeyUrl(page, 'transporters/add'))
    await chooseTransporterType(page, PRIVATE)
    await fillsPrivateNameThenCancelsToDashboard(page)

    await page.goto(transporterListUrl)
    await expect(
      page.getByRole('radio', { name: cannedCommercialTransporter.name })
    ).toBeChecked()
    await expect(
      page.getByRole('radio', {
        name: SOME_TYPED_TRANSPORTER_NAME,
        exact: true
      })
    ).toHaveCount(0)

    await page.goto(hubUrl)
    await expect(transportTaskRow()).toContainText(hubCopy.statuses.complete)
  })
})

test.describe('a refused private add form remembers what was entered', () => {
  test('shows the entered values again when the trader leaves and comes back', async ({
    page
  }) => {
    await signIn(page)
    await answerTransporterType(page, PRIVATE)
    await fillPrivateTransporter(page, {
      ...validPrivateTransporter,
      email: ''
    })
    await saveAndContinue(page).click()
    await expect(errorSummary(page)).toBeVisible()

    await page.goto(journeyUrl(page, 'transporters'))
    await page.goto(journeyUrl(page, PRIVATE_ADD_SLUG))

    await expect(page.locator(addressLine1Input)).toHaveValue(
      validPrivateTransporter.addressLine1
    )
    await expect(
      page.getByLabel(copy.privateTransporterDetails.fields.email)
    ).toHaveValue('')
  })
})

test.describe('saving and cancelling the private form without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test.beforeEach(async ({ page }) => {
    await signInWithOwnTransporterStore(page)
  })

  test('a complete save lands on the transporter list under the named banner', async ({
    page
  }) => {
    await answerTransporterType(page, PRIVATE)
    await fillPrivateTransporter(page, handTypedTransporter)
    await saveAndContinue(page).click()

    await expectTransporterListShowsAddedBanner(
      page,
      sentenceCasedTransporterName(handTypedTransporter.nameOrOrganisationName)
    )
  })

  test('cancel takes the trader to the dashboard', async ({ page }) => {
    await answerTransporterType(page, PRIVATE)
    await page
      .locator('#nameOrOrganisationName')
      .fill(SOME_TYPED_TRANSPORTER_NAME)
    await cancelAndReturnToDashboard(
      page,
      copy.privateTransporterDetails.cancelAndReturnToDashboard
    ).click()

    await expect(page).toHaveURL(BASE)
  })
})

test.describe('transporter pages accessibility', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('transporter list page has no serious or critical axe violations', async ({
    page
  }) => {
    await openTransporterList(page)
    await expectNoSeriousOrCriticalViolations(page, 'Transporter list')
  })

  test('transporter list page has no serious or critical axe violations with a refused pick', async ({
    page
  }) => {
    await openTransporterList(page)
    await submitTransporterNotOnTheList(page)

    await expectNoSeriousOrCriticalViolations(page, 'Transporter list, error')
  })

  test('transporter type page has no serious or critical axe violations', async ({
    page
  }) => {
    await openTransporterType(page)
    await expectNoSeriousOrCriticalViolations(page, 'Transporter type')
  })

  test('private transporter page has no serious or critical axe violations', async ({
    page
  }) => {
    await answerTransporterType(page, PRIVATE)
    await expectNoSeriousOrCriticalViolations(
      page,
      'Private transporter details'
    )
  })
})
