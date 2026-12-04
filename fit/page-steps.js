import { expect } from '@playwright/test'

import { STUB_BOOK } from '../src/server/app/services/address-book/stub/index.js'
import { copy as sharedAppCopy } from '../src/server/app/shared/copy.en.js'

export const FORM_GROUP_ANCESTOR_XPATH =
  'xpath=ancestor::*[contains(@class,"govuk-form-group")][1]'

/**
 * Fails unless the page's level 1 heading is showing with its caption, found by its text, above it.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ captionText: string, headingName: string }} options
 */
export const expectCaptionAboveHeading = async (
  page,
  { captionText, headingName }
) => {
  const heading = page.getByRole('heading', {
    level: 1,
    name: headingName,
    exact: true
  })
  const caption = page.getByRole('main').getByText(captionText, { exact: true })

  await expect(heading).toBeVisible()
  await expect(caption).toBeVisible()
  expect((await caption.boundingBox()).y).toBeLessThan(
    (await heading.boundingBox()).y
  )
}

/**
 * The page's error summary.
 *
 * @param {import('@playwright/test').Page} page
 * @returns {import('@playwright/test').Locator}
 */
export const errorSummary = (page) => page.getByRole('alert')

/**
 * The links of the page's error summary, narrowed to the one named when a name is given.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} [name] - the link's accessible name.
 * @param {{ exact?: boolean }} [options] - exact: true matches the whole accessible name only.
 * @returns {import('@playwright/test').Locator}
 */
export const errorSummaryLinks = (page, name, { exact } = {}) =>
  errorSummary(page).getByRole('link', { name, exact })

/**
 * The page's Back link.
 *
 * @param {import('@playwright/test').Page} page
 * @returns {import('@playwright/test').Locator}
 */
export const backLink = (page) =>
  page.getByRole('link', { name: 'Back', exact: true })

/**
 * The paragraph directly after a heading.
 *
 * @param {import('@playwright/test').Locator} heading
 * @returns {import('@playwright/test').Locator}
 */
export const paragraphFollowing = (heading) =>
  heading.locator('xpath=following-sibling::*[1][self::p]')

/**
 * Follows the error summary link named `message` and expects focus to land on
 * the field the link points to.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} message - the error summary link's accessible name.
 * @param {string | import('@playwright/test').Locator} field - the id of the
 *   field, or a locator for it.
 */
export const followErrorLinkToField = async (page, message, field) => {
  const link = errorSummaryLinks(page, message)
  await expect(link).toBeVisible()
  await link.click()
  const target = typeof field === 'string' ? page.locator('#' + field) : field
  await expect(target).toBeFocused()
}

const stubNameById = new Map(STUB_BOOK.map(({ id, name }) => [id, name]))

/** The name a party shows in the address-book picker: its own name, else the address book's name for its address id. */
export const partyPickerName = (party) =>
  party?.name ?? stubNameById.get(party?.addressId)

const datePickerOf = (page, label) =>
  page.locator('.moj-datepicker', { has: page.getByLabel(label) })

const dateToggleOf = (page, label) =>
  datePickerOf(page, label).getByRole('button', { name: 'Choose date' })

/** Opens the named date field's calendar with the mouse and returns its dialog. */
export const openDatePicker = async (page, label) => {
  await dateToggleOf(page, label).click()
  const dialog = datePickerOf(page, label).getByRole('dialog')
  await expect(dialog).toBeVisible()
  return dialog
}

const inUtc = (options) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...options })

/** The accessible name of a date's calendar button, such as "Monday 3 March 2025", for the date's UTC day. */
export const dayLabel = (date) =>
  `${inUtc({ weekday: 'long' }).format(date)} ${date.getUTCDate()} ${inUtc({ month: 'long' }).format(date)} ${date.getUTCFullYear()}`

const withinGridColumn = (locator, widthClass) =>
  locator.locator(
    `xpath=ancestor::*[contains(@class,"govuk-grid-column-${widthClass}")]`
  )

/**
 * The two-thirds grid column holding a locator, matching nothing when the
 * locator sits outside one.
 *
 * @param {import('@playwright/test').Locator} locator
 * @returns {import('@playwright/test').Locator}
 */
export const withinTwoThirdsColumn = (locator) =>
  withinGridColumn(locator, 'two-thirds')

/**
 * The full-width grid column holding a locator, matching nothing when the
 * locator sits outside one.
 *
 * @param {import('@playwright/test').Locator} locator
 * @returns {import('@playwright/test').Locator}
 */
export const withinFullWidthColumn = (locator) =>
  withinGridColumn(locator, 'full')

/** Selects the page's journey form. */
export const JOURNEY_FORM_SELECTOR = 'form[method="post"]'

/**
 * The page's journey form, the one that posts the page's answers.
 *
 * @param {import('@playwright/test').Page} page
 * @returns {import('@playwright/test').Locator}
 */
export const journeyFormOf = (page) => page.locator(JOURNEY_FORM_SELECTOR)

/**
 * Chooses a type-ahead option by its field's visible label: the enhanced
 * search box with JavaScript, the native select without it.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ label: string, optionName: string, query?: string, inputId?: string }} field
 *   - `query` is the text typed into the search box, defaulting to the option's name.
 *   - `inputId` scopes the label lookup to one form group when the page shows
 *   the same label more than once.
 */
export const chooseTypeAheadOption = async (
  page,
  { label, optionName, query = optionName, inputId }
) => {
  await page.waitForLoadState('load')
  const scope = inputId
    ? page.locator(`#${inputId}`).locator(FORM_GROUP_ANCESTOR_XPATH)
    : page
  const field = scope.getByLabel(label, { exact: true })
  if ((await field.evaluate((el) => el.tagName)) === 'SELECT') {
    await field.selectOption({ label: optionName })
    return
  }
  const searchBox = scope.getByRole('combobox', { name: label, exact: true })
  await expect(searchBox).toBeVisible()
  await expect(searchBox).toBeEnabled()
  await searchBox.click()
  await searchBox.fill(query)
  const option = page.getByRole('option', { name: optionName, exact: true })
  await expect(option).toBeVisible()
  await option.click()
}

export const taskRow = (page, title) =>
  page.getByRole('listitem').filter({
    has: page.getByText(title, { exact: true })
  })

export const setUploadFile = (
  page,
  filename,
  bytes,
  mimeType = 'application/pdf'
) => {
  const setFileTimeoutMs = 60_000
  return page.locator('input[type="file"]').setInputFiles(
    {
      name: filename,
      mimeType,
      buffer: bytes ?? Buffer.from('%PDF-1.4 test upload')
    },
    { timeout: setFileTimeoutMs }
  )
}

export const fillAddressSectionFromSameAs = async (
  page,
  { sectionTitle, sameAsLabel, addressName }
) => {
  await addressesSection(page, sectionTitle)
    .getByRole('button', { name: sameAsLabel })
    .click()
  await expect(
    addressesSection(page, sectionTitle).getByText(addressName, { exact: true })
  ).toBeVisible()
}

export const addressesSection = (page, heading) =>
  page.getByRole('region', { name: heading, exact: true })

export const MEANS_OF_TRANSPORT_SELECT = 'select#meansOfTransport'

export const chooseMeansOfTransport = (page, meansOfTransport) =>
  page.locator(MEANS_OF_TRANSPORT_SELECT).selectOption(meansOfTransport)

/**
 * Opens the page's current URL in a new signed-in context with JavaScript
 * switched off, hands that page to `use`, and closes the context afterwards.
 *
 * @param {import('@playwright/test').Page} page - the signed-in page to reopen
 * @param {import('@playwright/test').Browser} browser
 * @param {(plainPage: import('@playwright/test').Page) => Promise<void>} use
 */
export const withoutJavaScript = async (page, browser, use) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    storageState: await page.context().storageState()
  })
  try {
    const plainPage = await context.newPage()
    await plainPage.goto(page.url())
    await use(plainPage)
  } finally {
    await context.close()
  }
}

export const saveAndContinue = (page) =>
  page.getByRole('button', {
    name: sharedAppCopy.saveActions.saveAndContinue,
    exact: true
  })

export const saveAndReturnToHub = (
  page,
  label = sharedAppCopy.saveActions.saveAndReturnToHub
) =>
  page.getByRole('button', {
    name: label,
    exact: true
  })

export const cancelAndReturnToHub = (
  page,
  label = sharedAppCopy.saveActions.cancelAndReturnToHub
) =>
  page.getByRole('link', {
    name: label
  })

/**
 * Fails unless the journey form offers Save and continue, the save-and-return
 * control and the cancel link in that order, with the save-and-return control
 * as the form's last button.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ saveAndReturnToHubLabel?: string, cancelAndReturnToHubLabel?: string }} [labels] -
 *   the page's own words for the two return controls, defaulting to the shared copy.
 */
export const expectThreeSaveControls = async (
  page,
  {
    saveAndReturnToHubLabel = sharedAppCopy.saveActions.saveAndReturnToHub,
    cancelAndReturnToHubLabel = sharedAppCopy.saveActions.cancelAndReturnToHub
  } = {}
) => {
  const form = journeyFormOf(page)
  const saveControls = form
    .locator(saveAndContinue(page))
    .or(form.locator(saveAndReturnToHub(page, saveAndReturnToHubLabel)))
    .or(form.locator(cancelAndReturnToHub(page, cancelAndReturnToHubLabel)))

  await expect(saveControls).toHaveText([
    sharedAppCopy.saveActions.saveAndContinue,
    saveAndReturnToHubLabel,
    cancelAndReturnToHubLabel
  ])
  await expect(form.getByRole('button').last()).toHaveText(
    saveAndReturnToHubLabel
  )
}

export const cancelAndReturnToDashboard = (page, cancelName) =>
  page.getByRole('button', { name: cancelName, exact: true })

export const expectPageEndsWithPrimaryAndCancel = async (
  page,
  cancelName,
  primaryName = sharedAppCopy.saveActions.saveAndContinue
) => {
  const form = journeyFormOf(page)
  const buttons = form.getByRole('button')

  await expect(buttons).toHaveText([primaryName, cancelName])
  await expect(saveAndReturnToHub(page)).toHaveCount(0)
  await expect(cancelAndReturnToHub(page)).toHaveCount(0)

  const lastVisibleChild = form.locator('> *:visible').last()
  await expect(
    lastVisibleChild.getByRole('button', { name: primaryName, exact: true })
  ).toBeVisible()
  await expect(
    lastVisibleChild.getByRole('button', { name: cancelName, exact: true })
  ).toBeVisible()
}
