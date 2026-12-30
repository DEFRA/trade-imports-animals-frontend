import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

import { HTTP_STATUS_NOT_FOUND } from '../../../lib/http-status.js'
import { addUtcMonths, formatDateText } from '../../../lib/validate/calendar.js'
import { COUNTRY_LABELS } from '../../../services/countries/stub.js'
import { PORTS } from '../../../services/ports/stub.js'
import { copy as sharedAppCopy } from '../../../shared/copy.en.js'
import { copy as journeyCopy } from '../journeys/linear/features/journey-copy/copy/copy.en.js'
import {
  BISON_BISON_ROW,
  BOS_TAURUS_ROW,
  BUBALUS_BUBALIS_ROW,
  CAPRA_HIRCUS_ROW,
  EQUUS_ASINUS_ROW,
  EQUUS_CABALUS_ROW,
  FELIS_CATUS_ROW,
  GALLUS_GALLUS_ROW,
  MUSTELA_PUTORIUS_FURO_ROW,
  OVIS_ARIES_ROW,
  HATCHING_EGGS_ROW,
  PHASIANUS_ROW,
  SERPENTES_ROW,
  STRUTHIO_ROW,
  SUS_SCROFA_DOMESTICUS_ROW,
  labelFor
} from '../journeys/linear/features/commodities/search/test-support.js'
import { commodityLabel } from '../journeys/linear/features/commodities/commodity-label.js'
import { SET_BASE } from '../set.js'
import { STUB_BOOK } from '../../../services/address-book/stub/index.js'
import {
  chooseTypeAheadOption,
  errorSummary,
  JOURNEY_FORM_SELECTOR,
  journeyFormOf,
  openDatePicker,
  saveAndContinue,
  saveAndReturnToHub
} from '../../../../../../fit/page-steps.js'
import {
  journeyIdFromPageUnder,
  urlUnderBaseOf
} from '../../../../../../fit/set-journey-urls.js'
import { copy as additionalDetailsCopy } from '../journeys/linear/features/additional-details/copy/copy.en.js'
import { copy as addressesCopy } from '../journeys/linear/features/addresses/copy/copy.en.js'
import { copy as amendCopy } from '../journeys/linear/features/amend/copy/copy.en.js'
import { copy as checkAnswersCopy } from '../journeys/linear/features/check-answers/copy/copy.en.js'
import { copy as commoditiesCopy } from '../journeys/linear/features/commodities/copy/copy.en.js'
import { copy as dashboardCopy } from '../journeys/linear/features/dashboard/copy/copy.en.js'
import { copy as documentsCopy } from '../journeys/linear/features/documents/copy/copy.en.js'
import { copy as deleteDocumentCopy } from '../journeys/linear/features/documents/delete/copy/copy.en.js'
import { copy as hubCopy } from '../journeys/linear/features/hub/copy/copy.en.js'
import { copy as importReasonCopy } from '../journeys/linear/features/import-reason/copy/copy.en.js'
import { copy as originCopy } from '../journeys/linear/features/origin/copy/copy.en.js'
import { copy as pickerCopy } from '../journeys/linear/features/addresses/party-picker/copy/copy.en.js'
import { copy as transportCopy } from '../journeys/linear/features/transport/copy/copy.en.js'
import { sentenceCasedTransporterName } from '../journeys/linear/features/transport/transporter-add-session.js'
import {
  COMMERCIAL,
  PRIVATE,
  parties
} from '../../../services/transporters/index.js'
import {
  signIn,
  signInWithOwnTransporterStore
} from '../../../../../../fit/sign-in.js'

export { signIn, signInWithOwnTransporterStore }
export * from '../../../../../../fit/accessibility.js'
export * from '../../../../../../fit/page-steps.js'

export const BASE = SET_BASE

const COMMODITY_SEARCH = 'What are you importing?'
const COMMODITY_DETAILS = 'Commodity details'
const NUMBER_OF_ANIMALS = 'Number of animals'

const stubNameById = new Map(STUB_BOOK.map(({ id, name }) => [id, name]))

/** The name a party shows in the address-book picker: its own name, else the address book's name for its address id. */
export const partyPickerName = (party) =>
  party?.name ?? stubNameById.get(party?.addressId)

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

export const addressesSection = (page, heading) =>
  page.getByRole('region', { name: heading, exact: true })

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

export const MEANS_OF_TRANSPORT_SELECT = 'select#meansOfTransport'

export const chooseMeansOfTransport = (page, meansOfTransport) =>
  page.locator(MEANS_OF_TRANSPORT_SELECT).selectOption(meansOfTransport)

export const commoditySearchBox = (page) =>
  page.getByLabel(commoditiesCopy.search.searchLabel)

export const searchCommodities = async (page, term) => {
  await commoditySearchBox(page).fill(term)
  await page.getByRole('button', { name: 'Search', exact: true }).click()
}

/**
 * An ITAHC entry for the documents page, with the reference and file name the
 * test chooses.
 *
 * @param {string} reference
 * @param {string} filename
 * @returns {{ accompanyingDocumentReference: string, accompanyingDocumentType: string, accompanyingDocumentDateOfIssue: { day: string, month: string, year: string }, filename: string }}
 */
export const documentNamed = (reference, filename) => ({
  accompanyingDocumentReference: reference,
  accompanyingDocumentType: 'ITAHC',
  accompanyingDocumentDateOfIssue: { day: '3', month: '1', year: '2026' },
  filename
})

export const validCommercialTransporter = {
  approvalNumber: 'UK/BELF/T2/00104115',
  nameOrOrganisationName: 'Lough Neagh Livestock Ltd',
  addressLine1: '4 Quay Road',
  addressLine2: 'Unit 3',
  townOrCity: 'Belfast',
  county: 'County Antrim',
  postcode: 'BT1 3LG',
  email: 'movements@lough-neagh.example.com',
  phone: '+44 28 9000 0111'
}

const fillTransporterForm = async (page, fields) => {
  for (const [field, value] of Object.entries(fields)) {
    const control = page.locator(`#${field}`)
    if (field === 'country') {
      await control.selectOption(value)
    } else {
      await control.fill(value)
    }
  }
}

export const fillCommercialTransporter = (
  page,
  transporter = validCommercialTransporter
) => fillTransporterForm(page, transporter)

export const validPrivateTransporter = {
  nameOrOrganisationName: 'Jean Dupont',
  addressLine1: '10 Rue de la Ferme',
  addressLine2: 'Bâtiment 2',
  townOrCity: 'Calais',
  county: 'Pas-de-Calais',
  postcode: '62100',
  country: 'France',
  phone: '+33 3 21 00 00 00',
  email: 'jean.dupont@example.fr'
}

export const fillPrivateTransporter = (
  page,
  transporter = validPrivateTransporter
) => fillTransporterForm(page, transporter)

export const formSubmittedBy = async (button) => {
  const formId = await button.getAttribute('form')
  const page = button.page()
  return {
    form: page.locator(`form[id="${formId}"]`),
    submitButtons: page.locator(`button[form="${formId}"]`)
  }
}

export const amendFromList = async (page, reference) => {
  await page.goto(BASE)
  await page
    .getByRole('link', { name: `Amend notification ${reference}` })
    .click()
  await expect(
    page.getByRole('heading', { name: amendCopy.title, level: 1 })
  ).toBeVisible()
  await page.getByRole('button', { name: amendCopy.confirmButton }).click()
}

export const deleteFromReview = async (page, confirmationTitle) => {
  await page
    .getByRole('button', {
      name: journeyCopy.notificationActions.delete.text,
      exact: true
    })
    .click()
  await expect(
    page.getByRole('heading', { level: 1, name: confirmationTitle })
  ).toBeVisible()
}

export const cancelAmendLink = (page) =>
  page.locator('.app-journey-strip').getByRole('link', {
    name: sharedAppCopy.journeyStrip.cancelAmend,
    exact: true
  })

export {
  BISON_BISON_ROW,
  BOS_TAURUS_ROW,
  BUBALUS_BUBALIS_ROW,
  CAPRA_HIRCUS_ROW,
  EQUUS_ASINUS_ROW,
  EQUUS_CABALUS_ROW,
  FELIS_CATUS_ROW,
  GALLUS_GALLUS_ROW,
  MUSTELA_PUTORIUS_FURO_ROW,
  OVIS_ARIES_ROW,
  HATCHING_EGGS_ROW,
  PHASIANUS_ROW,
  SERPENTES_ROW,
  STRUTHIO_ROW,
  SUS_SCROFA_DOMESTICUS_ROW,
  labelFor
}

/**
 * Fails when the element's content is wider than the element.
 *
 * @param {import('@playwright/test').Locator} element
 * @param {string} subject - names the element in the failure message.
 */
export const expectNoHorizontalOverflow = async (element, subject) => {
  const { overflowsBy, offenders } = await element.evaluate((el) => {
    const rightEdge = el.getBoundingClientRect().left + el.clientWidth
    const longestSnippet = 30
    const mostOffenders = 10
    const textSnippetOf = (descendant) =>
      (descendant.textContent ?? '').trim().slice(0, longestSnippet)
    return {
      overflowsBy: el.scrollWidth - el.clientWidth,
      offenders: [...el.querySelectorAll('*')]
        .filter(
          (descendant) => descendant.getBoundingClientRect().right > rightEdge
        )
        .slice(0, mostOffenders)
        .map(
          (descendant) =>
            `${descendant.tagName.toLowerCase()}.${descendant.className || '(no class)'} "${textSnippetOf(descendant)}"`
        )
    }
  })
  const viewportWidth = element.page().viewportSize().width

  expect(
    overflowsBy,
    `${subject} overflows horizontally at ${viewportWidth}px: ${offenders.join(', ')}`
  ).toBeLessThanOrEqual(0)
}

export const expectStyle = async (element, styles) => {
  for (const [property, value] of Object.entries(styles)) {
    await expect(element).toHaveCSS(property, value)
  }
}

/**
 * Reads computed properties of an element made only from the given class names
 * and inline styles, then removes it.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ tagName: string, className?: string, cssText?: string, focused?: boolean, properties: string[] }} reference
 * @returns {Promise<Record<string, string>>} each property's computed value.
 */
export const measureReferenceElement = (
  page,
  { tagName, className = '', cssText = '', focused = false, properties }
) =>
  page.evaluate(
    (request) => {
      const reference = document.createElement(request.tagName)
      reference.className = request.className
      reference.style.cssText = request.cssText
      document.body.append(reference)
      try {
        if (request.focused) {
          reference.focus()
        }
        const style = window.getComputedStyle(reference)
        return Object.fromEntries(
          request.properties.map((name) => [name, style.getPropertyValue(name)])
        )
      } finally {
        reference.remove()
      }
    },
    { tagName, className, cssText, focused, properties }
  )

/**
 * Reads a GOV.UK colour token as the browser resolves it.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} token - the custom property name without `--govuk-` and `-colour`, such as `error`.
 * @returns {Promise<string>} the resolved colour.
 */
export const govukColourOf = async (page, token) => {
  const { color } = await measureReferenceElement(page, {
    tagName: 'span',
    cssText: `color: var(--govuk-${token}-colour)`,
    properties: ['color']
  })
  return color
}

/**
 * Reads the computed values GOV.UK gives text it hides from sight and keeps for a screen reader.
 *
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<Record<string, string>>} each property's computed value.
 */
export const govukVisuallyHiddenStyleOf = (page) =>
  measureReferenceElement(page, {
    tagName: 'span',
    className: 'govuk-visually-hidden',
    properties: ['position', 'overflow', 'white-space', 'clip-path']
  })

/**
 * Reads the computed background colour GOV.UK gives its primary button.
 *
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<Record<string, string>>} each property's computed value.
 */
export const govukPrimaryButtonStyleOf = (page) =>
  measureReferenceElement(page, {
    tagName: 'button',
    className: 'govuk-button',
    properties: ['background-color']
  })

export const PHONE_VIEWPORT = { width: 360, height: 740 }
export const DESKTOP_VIEWPORT = { width: 1280, height: 720 }

const documentTop = (locator) =>
  locator.evaluate((el) => el.getBoundingClientRect().top + window.scrollY)

const documentBottom = (locator) =>
  locator.evaluate((el) => el.getBoundingClientRect().bottom + window.scrollY)

const documentRight = (locator) =>
  locator.evaluate((el) => el.getBoundingClientRect().right + window.scrollX)

/**
 * Fails unless, once the layout settles, the second element has wrapped onto a line below the
 * first and the two end on the same right edge.
 *
 * @param {import('@playwright/test').Locator} above - the element on the upper line.
 * @param {import('@playwright/test').Locator} below - the element expected to have wrapped under it.
 * @param {string} subject - names the pair in the failure message.
 */
export const expectStackedOnSameRightEdge = async (above, below, subject) => {
  await expect
    .poll(
      async () => (await documentTop(below)) - (await documentBottom(above)),
      {
        message: `${subject} share a line, so there is no stacked alignment to check`
      }
    )
    .toBeGreaterThanOrEqual(0)

  const edgeTolerancePx = 1
  await expect
    .poll(
      async () =>
        Math.abs((await documentRight(below)) - (await documentRight(above))),
      { message: `${subject} end on different right edges` }
    )
    .toBeLessThanOrEqual(edgeTolerancePx)
}

export const urlUnderBase = urlUnderBaseOf(BASE)

export const journeyIdFromPage = journeyIdFromPageUnder(BASE)

const notificationUrl = (reference, slug = '') => {
  const slugPath = slug ? `/${slug}` : ''
  return `${BASE}/notifications/${reference}${slugPath}`
}

export const journeyUrl = (page, slug = '') =>
  notificationUrl(journeyIdFromPage(page), slug)

/**
 * The width of an element's content box, without its padding.
 *
 * @param {import('@playwright/test').Locator} locator
 * @returns {Promise<number>}
 */
export const contentWidthOf = (locator) =>
  locator.evaluate((el) => {
    const style = window.getComputedStyle(el)
    return (
      el.clientWidth -
      Number.parseFloat(style.paddingLeft) -
      Number.parseFloat(style.paddingRight)
    )
  })

/**
 * Posts the page's journey form to the declaration, with each given field
 * replacing the form's own field of that name. Every other field the form
 * holds, the concurrency token included, is sent as the page rendered it.
 *
 * @param {import('@playwright/test').Page} page
 * @param {Record<string, string>} fields - the field names and values to send.
 */
export const postJourneyFormToDeclaration = async (page, fields) => {
  const declarationPath = new URL(journeyUrl(page, 'declaration'), page.url())
    .pathname
  await page.evaluate(
    ({ action, formSelector, sentFields }) => {
      const form = document.querySelector(formSelector)
      form.action = action
      for (const [name, value] of Object.entries(sentFields)) {
        for (const existing of form.querySelectorAll(`[name="${name}"]`)) {
          existing.remove()
        }
        const input = document.createElement('input')
        input.type = 'hidden'
        input.name = name
        input.value = value
        form.append(input)
      }
      form.submit()
    },
    {
      action: declarationPath,
      formSelector: JOURNEY_FORM_SELECTOR,
      sentFields: fields
    }
  )
}

export const reviewCardFor = (page, headingName) =>
  page.getByRole('region', { name: headingName, exact: true })

export const expectMainImportReasonAndAdditionalDetailsNamed = async (page) => {
  for (const { message, anchor } of [
    {
      message: checkAnswersCopy.errors.entries.mainImportReason,
      anchor: '#main-import-reason'
    },
    {
      message: checkAnswersCopy.errors.entries.additionalDetails,
      anchor: '#additional-details'
    }
  ]) {
    await expect(page.getByRole('link', { name: message })).toHaveAttribute(
      'href',
      anchor
    )
    await expect(page.locator(anchor).getByText(message)).toBeVisible()
  }
}

export const formControls = (form) => form.getByRole('button')

export const reviewFootControls = (page) =>
  formControls(page.getByRole('main').locator('form').last())

export const expectDraftReviewEndsWithContinue = (page) =>
  expect(reviewFootControls(page)).toHaveText([checkAnswersCopy.submit.button])

export const notificationReferenceHeading = (page) =>
  page.getByRole('heading', {
    level: 1,
    name: journeyIdFromPage(page),
    exact: true
  })

export const viewHeaderTag = (page, statusText) =>
  page.getByRole('main').getByText(statusText, { exact: true })

export const journeyStrip = (page) => page.locator('.app-journey-strip')

export const journeyStripStatus = (page, statusText) =>
  journeyStrip(page).getByText(statusText, { exact: true })

export const expectDraftReview = async (page) => {
  await expect(notificationReferenceHeading(page)).toBeVisible()
  await expect(
    viewHeaderTag(page, sharedAppCopy.journeyStrip.draft)
  ).toBeVisible()
  await expectDraftReviewEndsWithContinue(page)
}

export const INFECTED_DOCUMENT_FILE_NAME = 'virus-invoice.pdf'
export const STILL_SCANNING_DOCUMENT_FILE_NAME = 'never-scans.pdf'

export const rowFor = (page, label) =>
  page
    .getByRole('term')
    .filter({ has: page.getByText(label, { exact: true }) })
    .locator('..')

/**
 * Fails unless the page's search box has its hint and one button,
 * named as the copy says, joined flush to its right edge, together
 * `expectedWidth` wide.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ search: { label: string, hint: string, button: string }, expectedWidth: number }} options
 */
export const expectSearchBoxJoinedToItsButton = async (
  page,
  { search, expectedWidth }
) => {
  const box = page.getByLabel(search.label, { exact: true })
  const button = page.getByRole('button', {
    name: search.button,
    exact: true
  })
  const wrapper = page.locator('.moj-search__input-wrapper', { has: box })

  await expect(box).toHaveAccessibleDescription(search.hint)
  await expect(wrapper.getByRole('button')).toHaveCount(1)
  await expect(button).toBeVisible()

  const boxEdge = await box.evaluate((el) => el.getBoundingClientRect().right)
  const buttonEdge = await button.evaluate(
    (el) => el.getBoundingClientRect().left
  )
  expect(buttonEdge).toBeCloseTo(boxEdge, 0)

  const { width } = await wrapper.boundingBox()
  const widthTolerancePx = 1
  expect(Math.abs(width - expectedWidth)).toBeLessThanOrEqual(widthTolerancePx)
}

/**
 * Presses Enter in the box with JavaScript off and fails unless the server
 * keeps the term and refuses nothing.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ search: { label: string }, term: string }} options
 */
export const searchByPressingEnter = async (page, { search, term }) => {
  const box = page.getByLabel(search.label, { exact: true })
  await box.fill(term)
  await Promise.all([page.waitForEvent('load'), box.press('Enter')])
  await expect(box).toHaveValue(term)
  await expect(errorSummary(page)).toHaveCount(0)
}

const expectCalendarEndsAboveNextQuestion = async (
  page,
  label,
  nextQuestionLabel
) => {
  const dialog = await openDatePicker(page, label)
  await expect(nextQuestionLabel).toBeVisible()
  const calendarBottom = await documentBottom(dialog)
  const nextQuestionTop = await documentTop(nextQuestionLabel)

  expect(calendarBottom).toBeLessThanOrEqual(nextQuestionTop)
}

export const describeCalendarPosition = ({
  fieldName,
  label,
  nextQuestionLabel
}) => {
  test(`the ${fieldName} calendar ends above the next question`, async ({
    page
  }) => {
    await expectCalendarEndsAboveNextQuestion(
      page,
      label,
      nextQuestionLabel(page)
    )
  })
}

export const { values } = JSON.parse(
  readFileSync(
    new URL(
      '../journeys/linear/flow/fixtures/happy-path.json',
      import.meta.url
    ),
    'utf8'
  )
)

const arrivalDate = addUtcMonths(new Date(), 1)
export const ARRIVAL_DATE_IN_WINDOW = formatDateText(arrivalDate)

const formatArrivalDateForDisplay = (date) => {
  const shortMonths = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec'
  ]
  return `${date.getUTCDate()} ${shortMonths[date.getUTCMonth()]} ${date.getUTCFullYear()}`
}
export const ARRIVAL_DATE_IN_WINDOW_DISPLAY =
  formatArrivalDateForDisplay(arrivalDate)

/**
 * Starts a notification from the dashboard and stops on the origin page.
 *
 * @param {import('@playwright/test').Page} page
 */
export const startNotificationAtOrigin = async (page) => {
  await page.goto(BASE)
  await page.getByRole('button', { name: 'Start a new notification' }).click()
  await expect(page).toHaveURL(urlUnderBase('/notifications/[^/]+/origin'))
  await expect(
    page.getByRole('heading', { name: originCopy.title })
  ).toBeVisible()
}

export const chooseCountryOfOrigin = (
  page,
  name = COUNTRY_LABELS[values.countryOfOrigin]
) =>
  chooseTypeAheadOption(page, {
    label: originCopy.country.label,
    query: name,
    optionName: name
  })

export const answerOriginEntry = async (page) => {
  await chooseCountryOfOrigin(page)
  await page.getByRole('radio', { name: 'No' }).check()
  await saveAndExpectLanding(page, LANDINGS.commodities)
}

const startNotificationWithOriginAnswered = async (page) => {
  await startNotificationAtOrigin(page)
  await answerOriginEntry(page)
}

/**
 * Asserts the overview page is showing.
 *
 * @param {import('@playwright/test').Page} page
 */
export const expectOverview = (page) =>
  expect(page.getByRole('heading', { name: hubCopy.title })).toBeVisible()

export const expectNotificationListOpen = (page) =>
  expect(
    page.getByRole('heading', { name: dashboardCopy.notificationsHeading })
  ).toBeVisible()

/**
 * Opens the notification's overview, then follows the link in the row titled
 * `rowTitle`.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} rowTitle - the title of the overview row to open.
 */
export const openFromOverviewRow = async (page, rowTitle) => {
  await openOverview(page)
  await page.getByRole('link', { name: rowTitle }).click()
}

/**
 * The URL of the notification view of the notification the page is on.
 *
 * @param {import('@playwright/test').Page} page
 * @returns {string}
 */
export const notificationViewUrl = (page) =>
  journeyUrl(page, 'notification-view')

/**
 * Opens the notification view of the notification the page is on.
 *
 * @param {import('@playwright/test').Page} page
 */
export const openNotificationView = (page) =>
  page.goto(notificationViewUrl(page))

/**
 * Makes the origin country select offer a country the page does not.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} [code] - the code and label of the extra option.
 */
export const chooseOutOfListCountry = (page, code = 'XX') =>
  page
    .locator('select#countryOfOrigin-select')
    .evaluate((select, outOfListCode) => {
      const option = document.createElement('option')
      option.value = outOfListCode
      option.textContent = outOfListCode
      select.append(option)
      select.value = outOfListCode
    }, code)

/**
 * The row of the added-documents table that mentions a reference.
 *
 * @param {import('@playwright/test').Page | import('@playwright/test').Locator} scope
 * @param {string} reference
 * @returns {import('@playwright/test').Locator}
 */
export const documentRowFor = (scope, reference) =>
  scope.getByRole('row').filter({ hasText: reference })

/**
 * Starts a notification, answers origin and stops on the overview.
 *
 * @param {import('@playwright/test').Page} page
 */
export const startNotification = async (page) => {
  await startNotificationWithOriginAnswered(page)
  await openOverview(page)
}

/**
 * Starts a notification, answers origin and opens the import reason page by address, leaving commodities unanswered.
 *
 * @param {import('@playwright/test').Page} page
 */
export const startNotificationAtImportReason = async (page) => {
  await startNotificationWithOriginAnswered(page)
  await page.goto(journeyUrl(page, 'import-reason'))
  await expect(
    page.getByRole('heading', { name: importReasonCopy.title })
  ).toBeVisible()
}

/**
 * Starts a notification and presses Save and continue through the origin and
 * commodity pages to the import reason page.
 *
 * @param {import('@playwright/test').Page} page
 */
export const saveAndContinueToImportReason = async (page) => {
  await startNotificationAtOrigin(page)

  await answerOriginDetails(page)
  await answerWhatYouAreImporting(page)
}

export const choosePortOfEntry = (page, option) => {
  const fixturePort = PORTS.find((port) => port.code === values.portOfEntry)
  const chosenOption = option ?? `${fixturePort.name} - ${fixturePort.code}`
  return chooseTypeAheadOption(page, {
    label: transportCopy.portOfEntry.port.label,
    query: chosenOption,
    optionName: chosenOption
  })
}

export const answerCountryOfOrigin = async (page) => {
  await page
    .getByRole('link', { name: 'Where is this consignment coming from?' })
    .click()
  await chooseCountryOfOrigin(page)
  await page.getByRole('radio', { name: 'No' }).check()
  await saveAndExpectLanding(page, LANDINGS.commodities)
  await openOverview(page)
}

export const tickSpecies = (page, { commodityCode, speciesLatinName }) =>
  page
    .getByRole('group', { name: commodityCode })
    .getByRole('checkbox', { name: labelFor(speciesLatinName), exact: true })
    .check()

export const selectSpecies = async (page, speciesToSelect) => {
  for (const chosen of speciesToSelect) {
    await searchCommodities(page, chosen.speciesLatinName)
    await tickSpecies(page, chosen)
  }
}

export const typeAndTickSpecies = async (page, chosen) => {
  await commoditySearchBox(page).fill(chosen.speciesLatinName)
  await tickSpecies(page, chosen)
}

export const numberOfAnimalsFor = async (page, { speciesLatinName }) => {
  const label = labelFor(speciesLatinName)
  await page
    .getByRole('heading', { level: 3, name: label, exact: true })
    .waitFor()
  const speciesHeadings = await page
    .getByRole('heading', { level: 3 })
    .allTextContents()
  const position = speciesHeadings.indexOf(label)
  if (position === -1) {
    throw new Error(
      `No "${label}" heading among: ${speciesHeadings.join(', ')}`
    )
  }
  return page
    .getByRole('textbox', { name: NUMBER_OF_ANIMALS, exact: true })
    .nth(position)
}

export const openCommoditySearch = async (page) => {
  await startNotification(page)
  await answerCountryOfOrigin(page)
  await page.getByRole('link', { name: COMMODITY_SEARCH }).click()
  await expect(
    page.getByRole('heading', { name: COMMODITY_SEARCH })
  ).toBeVisible()
}

export const openCommodityDetails = async (page, speciesToSelect) => {
  await openCommoditySearch(page)
  await selectSpecies(page, speciesToSelect)
  await saveAndReturnToHub(page).click()
  await expect(page.getByRole('heading', { name: 'Overview' })).toBeVisible()
  await page.getByRole('link', { name: COMMODITY_DETAILS, exact: true }).click()
  await expect(
    page.getByRole('heading', { name: COMMODITY_DETAILS })
  ).toBeVisible()
}

export const selectedSummary = (page) => page.locator('#commodity-selection')

export const expectSpeciesSelected = async (
  page,
  { commodityCode, speciesLatinName }
) => {
  const commodityLine = page.getByText(`${commodityLabel(commodityCode)}:`, {
    exact: true
  })
  const group = selectedSummary(page)
    .getByRole('listitem')
    .filter({ has: commodityLine })
  await expect(group.locator(commodityLine)).toBeVisible()
  await expect(
    group
      .getByRole('listitem')
      .filter({ has: page.getByText(speciesLatinName, { exact: true }) })
  ).toBeVisible()
}

const speciesRemoveButton = (page, { commodityCode, speciesLatinName }) =>
  selectedSummary(page).getByRole('button', {
    name: commoditiesCopy.search.selected.remove(
      speciesLatinName,
      commodityLabel(commodityCode)
    ),
    exact: true
  })

export const pressSpeciesRemove = (page, row) =>
  speciesRemoveButton(page, row).click()

export const pressClearAll = (page) =>
  page
    .getByRole('button', { name: commoditiesCopy.search.selected.clearAll })
    .click()

export const unlockSections = async (page, chosen = FELIS_CATUS_ROW) => {
  await answerCountryOfOrigin(page)
  await answerWhatYouAreImportingFromOverview(page, chosen)
  await page.getByRole('link', { name: COMMODITY_DETAILS }).click()
  await expect(
    page.getByRole('heading', { name: COMMODITY_DETAILS })
  ).toBeVisible()
  await page.getByLabel(NUMBER_OF_ANIMALS).fill('1')
  await saveAndExpectLanding(page, LANDINGS.animalIdentification)
  await openOverview(page)
}

/**
 * Opens the document upload page from a fresh notification with the origin,
 * commodity and commodity details answered.
 *
 * @param {import('@playwright/test').Page} page
 */
export const openDocuments = async (page) => {
  await startNotification(page)
  await unlockSections(page)
  await page.getByRole('link', { name: 'Upload documents' }).click()
  await expect(
    page.getByRole('heading', { name: documentsCopy.title })
  ).toBeVisible()
}

export const addDocument = async (page, entry) => {
  await page
    .getByLabel(documentsCopy.reference.label)
    .fill(entry.accompanyingDocumentReference)
  await page
    .getByLabel(documentsCopy.documentType.label)
    .selectOption(entry.accompanyingDocumentType)
  const issued = entry.accompanyingDocumentDateOfIssue
  await page
    .getByLabel(documentsCopy.dateOfIssue.label)
    .fill(`${issued.day}/${issued.month}/${issued.year}`)
  await setUploadFile(page, entry.filename)
  await page.getByRole('button', { name: documentsCopy.addAnother }).click()
}

export const removeLinkIn = (container, reference) =>
  container.getByRole('link', {
    name: `${documentsCopy.remove} ${reference}`,
    exact: true
  })

export const removeLinkFor = (page, reference) =>
  removeLinkIn(documentRowFor(page, reference), reference)

export const openDeleteDocument = async (page, reference) => {
  await removeLinkFor(page, reference).click()
  await expect(
    page.getByRole('heading', { name: deleteDocumentCopy.title, level: 1 })
  ).toBeVisible()
}

export const confirmDeleteDocument = async (page) => {
  await page
    .getByRole('button', { name: deleteDocumentCopy.confirmButton })
    .click()
  await expect(
    page.getByRole('heading', { name: documentsCopy.title, level: 1 })
  ).toBeVisible()
}

export const removeDocument = async (page, reference) => {
  await openDeleteDocument(page, reference)
  await confirmDeleteDocument(page)
}

export const save = async (page) => {
  await saveAndContinue(page).click()
}

export const LANDINGS = {
  commodities: { slug: 'commodities', title: commoditiesCopy.search.title },
  importReason: { slug: 'import-reason', title: importReasonCopy.title },
  commodityDetails: {
    slug: 'consignment-details',
    title: commoditiesCopy.consignmentDetails.title
  },
  animalIdentification: {
    slug: 'commodities/identification',
    title: commoditiesCopy.identification.title
  },
  additionalDetails: {
    slug: 'additional-details',
    title: additionalDetailsCopy.title
  },
  arrivalDetails: {
    slug: 'port-of-entry',
    title: transportCopy.portOfEntry.title
  },
  transitCountries: {
    slug: 'transit-countries',
    title: transportCopy.transitCountries.title
  },
  transporters: {
    slug: 'transporters',
    title: transportCopy.transporters.title
  },
  documents: { slug: 'accompanying-documents', title: documentsCopy.title },
  addresses: { slug: 'addresses', title: addressesCopy.page.title }
}

export const expectLanding = async (page, { slug, title }) => {
  await expect(page).toHaveURL(urlUnderBase(`/notifications/[^/]+/${slug}`))
  await expect(
    page.getByRole('heading', {
      name: title,
      exact: true
    })
  ).toBeVisible()
}

export const saveAndExpectLanding = async (page, landing) => {
  await save(page)
  await expectLanding(page, landing)
}

export const saveAndExpectOverview = async (page) => {
  await saveAndReturnToHub(page).click()
  await expectOverview(page)
}

export const openOverview = async (page) => {
  await page.goto(journeyUrl(page))
  await expectOverview(page)
}

export const openAddresses = async (page, species) => {
  await startNotification(page)
  await unlockSections(page, species)
  await page.getByRole('link', { name: hubCopy.rows.addresses.title }).click()
  await expectLanding(page, LANDINGS.addresses)
}

export const fillOriginDetails = async (
  page,
  {
    countryName,
    regionCode = values.regionOfOriginCode.slice(
      `${values.countryOfOrigin}-`.length
    ),
    internalReference = values.internalReferenceNumber
  } = {}
) => {
  await chooseCountryOfOrigin(page, countryName)
  await page.getByRole('radio', { name: 'Yes' }).check()
  await page
    .getByLabel('Enter the region of origin code', { exact: true })
    .fill(regionCode)
  await page
    .getByLabel('Your internal reference for this consignment (optional)')
    .fill(internalReference)
}

export const answerOriginDetails = async (page, answers) => {
  await fillOriginDetails(page, answers)
  await saveAndExpectLanding(page, LANDINGS.commodities)
}

export const answerWhatYouAreImporting = async (
  page,
  chosen = BOS_TAURUS_ROW
) => {
  await selectSpecies(page, [chosen])
  await saveAndExpectLanding(page, LANDINGS.importReason)
}

export const answerWhatYouAreImportingFromOverview = async (page, chosen) => {
  await page.getByRole('link', { name: hubCopy.rows.commodities.title }).click()
  await answerWhatYouAreImporting(page, chosen)
  await openOverview(page)
}

export const answerCommodityCounts = async (page) => {
  const [line] = values.commodityLines
  await expect(
    page.getByRole('heading', { name: COMMODITY_DETAILS })
  ).toBeVisible()
  await page.getByLabel(NUMBER_OF_ANIMALS).fill(line.numberOfAnimalsQuantity)
  await page
    .getByLabel('Number of packages (when required)')
    .fill(line.numberOfPackages)
  await saveAndExpectLanding(page, LANDINGS.animalIdentification)
}

export const answerAnimalIdentification = async (page) => {
  const [unit] = values.commodityLines[0].animalIdentifiers
  await expect(
    page.getByRole('heading', {
      name: LANDINGS.animalIdentification.title,
      exact: true
    })
  ).toBeVisible()
  await page
    .getByLabel('Ear tag', { exact: true })
    .fill(unit.animalIdentifierEarTag)
  await saveAndExpectLanding(page, LANDINGS.additionalDetails)
}

/**
 * Saves one animal per given microchip on the open commodity line, one save
 * each. With `leavesAnimalsOutstanding`, the last save uses Save and add
 * another rather than Save and finish, so animals the line still declares stay
 * outstanding.
 */
export const identifyAnimalsByMicrochip = async (
  page,
  microchips,
  { leavesAnimalsOutstanding = false } = {}
) => {
  const microchipField = page.locator('#animalIdentifierMicrochip-0')
  for (const [index, microchip] of microchips.entries()) {
    await microchipField.fill(microchip)
    await page
      .getByRole('button', {
        name:
          index === microchips.length - 1 && !leavesAnimalsOutstanding
            ? 'Save and finish'
            : 'Save and add another'
      })
      .click()
  }
}

/**
 * Reaches the review with each chosen species at its count and no animal
 * identified.
 *
 * @param {import('@playwright/test').Page} page
 * @param {Array<{ species: object, count: string }>} speciesCounts - the
 * species rows to select and the number of animals each holds.
 */
export const openReviewWithSpeciesCounts = async (page, speciesCounts) => {
  await openCommodityDetails(
    page,
    speciesCounts.map(({ species }) => species)
  )
  for (const { species, count } of speciesCounts) {
    await (await numberOfAnimalsFor(page, species)).fill(count)
  }
  await saveAndContinue(page).click()
  await openOverview(page)
  await openReviewFromHub(page)
}

/**
 * The saved-animals table row for the numbered animal of a species.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ speciesLatinName: string }} chosen - the species row.
 * @param {number} number - the animal's position on its card.
 * @returns {import('@playwright/test').Locator}
 */
export const savedAnimalRow = (page, chosen, number) =>
  page.getByRole('row').filter({
    hasText: commoditiesCopy.identification.animalRowNamed(
      labelFor(chosen.speciesLatinName),
      number
    )
  })

/**
 * Removes the numbered animal of a species from its saved-animals table.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ speciesLatinName: string }} chosen - the species row.
 * @param {number} number - the animal's position on its card.
 * @returns {Promise<import('@playwright/test').Locator>} the row that was removed.
 */
export const removeAnimalRow = async (page, chosen, number) => {
  const row = savedAnimalRow(page, chosen, number)
  await row
    .getByRole('button', { name: commoditiesCopy.identification.removeRow })
    .click()
  return row
}

export const answerImportReason = async (
  page,
  { leaveUnanswered = [] } = {}
) => {
  if (leaveUnanswered.includes('mainImportReason')) {
    await saveAndExpectOverview(page)
    return
  }
  await page.getByRole('radio', { name: 'Internal market' }).check()
  await page.getByRole('radio', { name: 'Breeding' }).check()
  await saveAndExpectLanding(page, LANDINGS.commodityDetails)
}

export const answerAdditionalDetails = async (
  page,
  { leaveUnanswered = [] } = {}
) => {
  const leavesCertifiedFor = leaveUnanswered.includes('certifiedFor')
  const leavesUnweaned = leaveUnanswered.includes('unweaned')
  await expect(
    page.getByRole('heading', {
      name: LANDINGS.additionalDetails.title,
      exact: true
    })
  ).toBeVisible()
  if (!leavesCertifiedFor) {
    await page.getByRole('radio', { name: 'Slaughter' }).check()
  }
  if (!leavesUnweaned) {
    await page
      .getByRole('group', {
        name: 'Does the consignment contain any unweaned animals?'
      })
      .getByRole('radio', { name: 'No' })
      .check()
  }
  if (leavesCertifiedFor || leavesUnweaned) {
    await saveAndExpectOverview(page)
    return
  }
  await saveAndExpectLanding(page, LANDINGS.arrivalDetails)
}

export const searchAddresses = async (page, query) => {
  await page.getByLabel(pickerCopy.search.label).fill(query)
  await page
    .getByRole('button', { name: pickerCopy.search.button, exact: true })
    .click()
}

export const openPartyPicker = async (page, party) => {
  await page.getByRole('link', { name: party.add, exact: true }).click()
  await expect(page.getByRole('heading', { name: party.title })).toBeVisible()
}

export const pickParty = async (page, party) => {
  await openPartyPicker(page, party)
  await page
    .getByRole('radio', { name: partyPickerName(values[party.id]) })
    .check()
  await saveAndContinue(page).click()
}

export const pickEveryParty = async (page, partiesToPick) => {
  for (const party of partiesToPick) {
    await pickParty(page, party)
  }
}

export const addPlaceOfDestination = async (page) => {
  await page
    .getByRole('link', { name: 'Add a place of destination', exact: true })
    .click()
  await page
    .getByRole('radio', { name: partyPickerName(values.placeOfDestination) })
    .check()
  await saveAndExpectLanding(page, LANDINGS.addresses)
}

export const answerConsignmentAddresses = async (page) => {
  const partyLinks = [
    ['Add a consignor', partyPickerName(values.consignor)],
    ['Add a place of origin', partyPickerName(values.placeOfOrigin)],
    ['Add a consignee', partyPickerName(values.consignee)],
    ['Add an importer', partyPickerName(values.importer)]
  ]
  for (const [addLink, name] of partyLinks) {
    await page.getByRole('link', { name: addLink, exact: true }).click()
    await page.getByRole('radio', { name }).check()
    await saveAndExpectLanding(page, LANDINGS.addresses)
  }
  await addPlaceOfDestination(page)
  await answerCphNumberFromAddLink(page)
  await save(page)
  await expectDraftReview(page)
}

export const answerCphNumber = async (page) => {
  const [county, parish, holding] = values.countyParishHoldingCph.split('/')
  await expect(
    page.getByRole('heading', {
      name: 'Add the county parish holding number (CPH)'
    })
  ).toBeVisible()
  await page.getByLabel('County', { exact: true }).fill(county)
  await page.getByLabel('Parish', { exact: true }).fill(parish)
  await page.getByLabel('Holding number', { exact: true }).fill(holding)
  await saveAndExpectLanding(page, LANDINGS.addresses)
}

export const openCphNumberFromAddLink = async (page) => {
  await page
    .getByRole('link', { name: 'Add a CPH number', exact: true })
    .click()
}

export const answerCphNumberFromAddLink = async (page) => {
  await openCphNumberFromAddLink(page)
  await answerCphNumber(page)
  await expect(
    page.getByRole('heading', { name: 'Consignment addresses' })
  ).toBeVisible()
}

export const openPermanentAddressFromAddLink = async (page) => {
  await page
    .getByRole('link', { name: 'Add a permanent address', exact: true })
    .click()
}

/**
 * Answers one permanent address card, found by its heading.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} cardHeading - the card's title, such as "Felis catus 1".
 * @param {object} [newAddress] - the hand-entered address fields to fill.
 * Checks "Same as the place of destination (POD)" when omitted.
 */
export const answerPermanentAddressCard = async (
  page,
  cardHeading,
  newAddress
) => {
  const card = page.getByRole('region', { name: cardHeading, exact: true })
  if (!newAddress) {
    await card
      .getByRole('radio', { name: 'Same as the place of destination (POD)' })
      .check()
    return
  }
  await card.getByRole('radio', { name: 'Enter a new address' }).check()
  const PERMANENT_ADDRESS_FIELD_LABELS = {
    nameOrOrganisationName: 'Name or organisation name',
    addressLine1: 'Address line 1',
    addressLine2: 'Address line 2 (optional)',
    townOrCity: 'Town or city',
    county: 'County (optional)',
    postcode: 'Postcode or Zip code',
    email: 'Email address',
    phone: 'Phone number'
  }
  for (const [field, label] of Object.entries(PERMANENT_ADDRESS_FIELD_LABELS)) {
    const value = newAddress[field]
    if (value) {
      await card.getByLabel(label, { exact: true }).fill(value)
    }
  }
}

export const fillArrivalDetails = async (page) => {
  await page
    .getByLabel('Arrival date at port of entry')
    .fill(ARRIVAL_DATE_IN_WINDOW)
  await choosePortOfEntry(page)
  await chooseMeansOfTransport(page, values.meansOfTransport)
  await page
    .getByLabel('Transport identification')
    .fill(values.transportIdentification)
  await page
    .getByLabel('Transport document reference')
    .fill(values.transportDocumentReference)
}

export const answerArrivalDetails = async (page) => {
  await fillArrivalDetails(page)
  await saveAndExpectLanding(page, LANDINGS.transitCountries)
}

export const addTransitCountry = async (page, name) => {
  await chooseTypeAheadOption(page, {
    label: transportCopy.transitCountries.country.label,
    query: name,
    optionName: name
  })
  await page.getByRole('button', { name: 'Add country', exact: true }).click()
  await expect(page.getByRole('cell', { name, exact: true })).toBeVisible()
}

export const answerTransitCountries = async (page) => {
  await addTransitCountry(page, 'France')
  await addTransitCountry(page, 'Belgium')
  await saveAndExpectLanding(page, LANDINGS.transporters)
}

/**
 * Opens the arrival details page from a fresh notification with the origin,
 * commodity and commodity details answered.
 *
 * @param {import('@playwright/test').Page} page
 */
export const openArrival = async (page) => {
  await startNotification(page)
  await unlockSections(page)
  await page
    .getByRole('link', { name: transportCopy.portOfEntry.title })
    .click()
  await expect(
    page.getByRole('heading', { name: transportCopy.portOfEntry.title })
  ).toBeVisible()
}

/**
 * Chooses the means of transport, saves, checks the page Save and continue opens and returns to the overview.
 *
 * @param {import('@playwright/test').Page} page - the arrival details page.
 * @param {string} meansOfTransport - the option value to choose.
 * @param {object} expected
 * @param {{ slug: string, title: string }} expected.landing - the page Save and continue opens, one of `LANDINGS`.
 */
export const chooseMeansAndSave = async (
  page,
  meansOfTransport,
  { landing }
) => {
  await chooseMeansOfTransport(page, meansOfTransport)
  await saveAndExpectLanding(page, landing)
  await openOverview(page)
}

const saveArrivalWithMeans = async (page, meansOfTransport, { landing }) => {
  await openArrival(page)
  await chooseMeansAndSave(page, meansOfTransport, { landing })
}

/**
 * Saves the arrival details by air, a means of transport with no transit countries.
 *
 * @param {import('@playwright/test').Page} page
 */
export const saveArrivalByAir = (page) =>
  saveArrivalWithMeans(page, 'AIRPLANE', { landing: LANDINGS.transporters })

/**
 * Opens the transit countries page from a fresh notification, arriving by road.
 *
 * @param {import('@playwright/test').Page} page
 */
export const openTransit = async (page) => {
  await saveArrivalWithMeans(page, values.meansOfTransport, {
    landing: LANDINGS.transitCountries
  })
  await page
    .getByRole('link', {
      name: hubCopy.rows.transitCountries.title,
      exact: true
    })
    .click()
  await expect(
    page.getByRole('heading', { name: transportCopy.transitCountries.title })
  ).toBeVisible()
}

/**
 * Opens the transporter list from a fresh notification, arriving by air.
 *
 * @param {import('@playwright/test').Page} page
 */
export const openTransporterList = async (page) => {
  await saveArrivalByAir(page)
  await page.getByRole('link', { name: hubCopy.rows.transporter.title }).click()
  await expect(
    page.getByRole('heading', { name: transportCopy.transporters.title })
  ).toBeVisible()
}

export const cannedPrivateTransporter = parties().find(
  (record) => record.type === PRIVATE
)

export const cannedCommercialTransporter = parties().find(
  (record) => record.type === COMMERCIAL
)

/**
 * Saves the transporter list with a pick, returns to the overview and expects
 * the transporter page to name that transporter in its "Selected transporter"
 * summary.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ name: string }} transporter - the listed transporter picked.
 */
export const saveAndExpectTransporterChosen = async (page, transporter) => {
  await saveAndExpectOverview(page)
  await page.goto(journeyUrl(page, 'transporters'))
  await expectSelectedTransporter(page, transporter.name)
}

/**
 * Picks a transporter from the transporter list of a fresh notification
 * arriving by air, saves it, returns to the overview and expects the
 * transporter page to name that transporter in its "Selected transporter"
 * summary.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ name: string }} transporter - the listed transporter to pick.
 */
export const saveTransporterFromList = async (page, transporter) => {
  await openTransporterList(page)
  await page.getByRole('radio', { name: transporter.name }).check()
  await saveAndExpectTransporterChosen(page, transporter)
}

/**
 * Opens the transporter type question from the transporter list.
 *
 * @param {import('@playwright/test').Page} page
 */
export const openTransporterType = async (page) => {
  await openTransporterList(page)
  await page
    .getByRole('button', { name: transportCopy.transporters.add })
    .click()
  await expect(
    page.getByRole('heading', { name: transportCopy.transporterAdd.title })
  ).toBeVisible()
}

/**
 * Chooses a transporter type from the type question and reaches that type's
 * own add form.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} transporterType - `COMMERCIAL` or `PRIVATE`.
 */
export const answerTransporterType = async (page, transporterType) => {
  await openTransporterType(page)
  await chooseTransporterType(page, transporterType)
}

/**
 * Chooses a transporter type on the type question and continues to that
 * type's own add form.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} transporterType - `COMMERCIAL` or `PRIVATE`.
 */
export const chooseTransporterType = async (page, transporterType) => {
  const optionText = {
    [COMMERCIAL]: transportCopy.transporterAdd.options.Commercial.text,
    [PRIVATE]: transportCopy.transporterAdd.options.Private.text
  }
  const destinationTitle = {
    [COMMERCIAL]: transportCopy.commercialTransporterDetails.title,
    [PRIVATE]: transportCopy.privateTransporterDetails.title
  }
  await page
    .getByRole('radio', {
      name: optionText[transporterType]
    })
    .check()
  await continueTransporterType(page).click()
  await expect(
    page.getByRole('heading', {
      name: destinationTitle[transporterType]
    })
  ).toBeVisible()
}

export const answerTransporter = async (page) => {
  await page
    .getByRole('radio', { name: values.commercialTransporter.name })
    .check()
  await saveAndContinue(page).click()
  await expectLanding(page, LANDINGS.documents)
}

/**
 * Answers the whole notification one task row at a time.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ skipAnimalIdentification?: boolean, skipTransitCountries?: boolean, leaveUnanswered?: Array<'mainImportReason' | 'certifiedFor' | 'unweaned'> }} [options] -
 *   pass `skipAnimalIdentification` to leave the identification row
 *   untouched, `skipTransitCountries` to add no transit country, and
 *   `leaveUnanswered` to leave the named questions unchosen, leaving their
 *   pages by Save and return to overview.
 */
export const completeAnswerSections = async (
  page,
  {
    skipAnimalIdentification = false,
    skipTransitCountries = false,
    leaveUnanswered = []
  } = {}
) => {
  const task = (name) => page.getByRole('link', { name }).click()

  await task('Where is this consignment coming from?')
  await answerOriginDetails(page)
  await openOverview(page)

  await answerWhatYouAreImportingFromOverview(page)
  await task(COMMODITY_DETAILS)
  await answerCommodityCounts(page)
  await openOverview(page)

  if (!skipAnimalIdentification) {
    await task('Identification details')
    await answerAnimalIdentification(page)
    await openOverview(page)
  }

  await task(hubCopy.rows.importReason.title)
  await answerImportReason(page, { leaveUnanswered })
  await openOverview(page)
  await task('Additional details')
  await answerAdditionalDetails(page, { leaveUnanswered })
  await openOverview(page)

  await task(hubCopy.rows.addresses.title)
  await answerConsignmentAddresses(page)
  await openOverview(page)

  await task('Arrival details')
  await answerArrivalDetails(page)
  await openOverview(page)
  if (!skipTransitCountries) {
    await task('Transit countries')
    await answerTransitCountries(page)
    await openOverview(page)
  }
  await task('Transport details')
  await answerTransporter(page)
  await openOverview(page)
}

export const openReviewFromHub = async (page) => {
  await page.getByRole('button', { name: 'Review and submit' }).click()
  await expect(page).toHaveURL(
    urlUnderBase('/notifications/[^/]+/notification-view')
  )
}

export const createAnsweredNotification = async (page) => {
  await startNotification(page)
  await completeAnswerSections(page)
  const sourceReference = journeyIdFromPage(page)
  await page.goto(BASE)
  return sourceReference
}

export const copyNotification = (page, sourceReference) =>
  page
    .getByRole('button', {
      name: `${journeyCopy.notificationActions.copy.text} ${dashboardCopy.actionHidden(sourceReference)}`
    })
    .click()

/** The internal reference `changeAnswerInAnotherTab` saves. */
export const ANOTHER_TAB_INTERNAL_REFERENCE = 'CHANGED-IN-ANOTHER-TAB'

/**
 * Changes a saved answer of the named notification in a second page of the
 * same browser session, so its concurrency token moves past what an earlier
 * page rendered.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} reference
 */
export const changeAnswerInAnotherTab = async (page, reference) => {
  const other = await page.context().newPage()
  await other.goto(notificationUrl(reference, 'origin'))
  await other
    .getByLabel(originCopy.internalReference.label)
    .fill(ANOTHER_TAB_INTERNAL_REFERENCE)
  await other.getByRole('button', { name: 'Save and continue' }).click()
  await expect(other).not.toHaveURL(urlUnderBase('/notifications/[^/]+/origin'))
  await other.close()
}

const uploadItahc = async (page) => {
  const itahc = documentNamed('GBHC0000000001', 'itahc.pdf')
  await openFromOverviewRow(page, hubCopy.rows.documents.title)
  await addDocument(page, itahc)
  await saveAndExpectOverview(page)
  await openFromOverviewRow(page, hubCopy.rows.documents.title)
  await expect(
    documentRowFor(page, itahc.accompanyingDocumentReference)
  ).toContainText(documentsCopy.scanTags.complete)
  await saveAndExpectOverview(page)
}

/**
 * Answers every section, reviews and declares a new notification.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ withItahc?: boolean }} [options] - `withItahc` uploads an ITAHC
 * before the review.
 * @returns {Promise<string>} the submitted notification's reference.
 */
export const submitCompleteNotification = async (
  page,
  { withItahc = false } = {}
) => {
  await startNotification(page)
  await completeAnswerSections(page)
  if (withItahc) {
    await uploadItahc(page)
  }
  await openReviewFromHub(page)
  await page.getByRole('button', { name: 'Continue' }).click()
  await page
    .getByRole('checkbox', { name: /I confirm that I have reviewed/ })
    .check()
  await page.getByRole('button', { name: 'Continue' }).click()
  return journeyIdFromPage(page)
}

export const changeOriginOnAmendment = async (page, internalReference) => {
  await page.getByRole('link', { name: 'Change origin of import' }).click()
  await chooseCountryOfOrigin(page, 'France')
  await page
    .getByLabel('Your internal reference for this consignment (optional)')
    .fill(internalReference)
  await page.getByRole('button', { name: 'Save and continue' }).click()
  await expect(
    page.getByRole('heading', { name: COMMODITY_SEARCH })
  ).toBeVisible()
  await openNotificationView(page)
}

export const amendChangeOriginAndOpenCancel = async (page, reference) => {
  await amendFromList(page, reference)
  await expect(cancelAmendLink(page)).toBeVisible()
  await changeOriginOnAmendment(page, 'DiscardMe99')
  await cancelAmendLink(page).click()
}

export const continueTransporterType = (page) =>
  page.getByRole('button', {
    name: transportCopy.transporterAdd.continueButton,
    exact: true
  })

/**
 * Fails unless the primary named — Save and continue by default — is the
 * journey form's last button, nothing follows it in the form, and Save and
 * return to overview is not offered.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} [primaryName] - the primary's accessible name.
 */
export const expectPageEndsWithPrimaryAlone = async (
  page,
  primaryName = sharedAppCopy.saveActions.saveAndContinue
) => {
  const form = journeyFormOf(page)
  const lastControl = form.getByRole('button').or(form.getByRole('link')).last()

  await expect(lastControl).toHaveText(primaryName)
  await expect(saveAndReturnToHub(page)).toHaveCount(0)

  const lastVisibleChild = form.locator('> *:visible').last()
  await expect(
    lastVisibleChild.getByRole('button', { name: primaryName, exact: true })
  ).toBeVisible()
}

/**
 * The "Selected transporter" summary of the transporter page.
 *
 * @param {import('@playwright/test').Page} page
 */
export const selectedTransporterInset = (page) =>
  page.locator('[data-selected-transporter] .govuk-inset-text')

/**
 * Fails unless the address answers with the service's page not found at HTTP 404.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} url - the address to open.
 */
export const expectPageNotFoundAt = async (page, url) => {
  const response = await page.goto(url)

  expect(response.status()).toBe(HTTP_STATUS_NOT_FOUND)
  await expect(
    page.getByRole('heading', { level: 1, name: '404', exact: true })
  ).toBeVisible()
  await expect(page.getByText('Page not found')).toBeVisible()
}

const transporterSearchBox = (page) =>
  page.getByLabel(transportCopy.transporters.search.label, { exact: true })

/**
 * Fails unless the transporter page shows the "Selected transporter" summary
 * naming the given transporter, and neither the search box nor the list.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} transporterName - the name the summary reads.
 */
export const expectSelectedTransporter = async (page, transporterName) => {
  await expect(
    page.getByRole('heading', {
      name: transportCopy.transporters.selected.heading
    })
  ).toBeVisible()
  await expect(selectedTransporterInset(page)).toContainText(transporterName)
  await expect(transporterSearchBox(page)).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: transportCopy.transporters.add })
  ).toHaveCount(0)
  await expect(page.getByRole('radio')).toHaveCount(0)
}

/**
 * Fails unless the transporter page shows the search box, the Add a
 * transporter button and the list, and no "Selected transporter" summary.
 *
 * @param {import('@playwright/test').Page} page
 */
export const expectTransporterList = async (page) => {
  await expect(
    page.getByRole('heading', {
      name: transportCopy.transporters.selected.heading
    })
  ).toHaveCount(0)
  await expect(transporterSearchBox(page)).toBeVisible()
  await expect(
    page.getByRole('heading', {
      name: transportCopy.transporters.resultsHeading
    })
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: transportCopy.transporters.add })
  ).toBeVisible()
}

/**
 * Chooses Change on the "Selected transporter" summary and expects the list.
 *
 * @param {import('@playwright/test').Page} page
 */
export const changeSelectedTransporter = async (page) => {
  await page
    .getByRole('link', {
      name: `${transportCopy.transporters.selected.change} ${transportCopy.transporters.selected.hiddenSuffix}`
    })
    .click()
  await expectTransporterList(page)
}

/**
 * Chooses Remove on the "Selected transporter" summary and expects the list.
 *
 * @param {import('@playwright/test').Page} page
 */
export const removeSelectedTransporter = async (page) => {
  await page
    .getByRole('button', {
      name: `${transportCopy.transporters.selected.remove} ${transportCopy.transporters.selected.hiddenSuffix}`
    })
    .click()
  await expectTransporterList(page)
}

/**
 * Fails unless the transporter page shows the "Selected transporter" summary
 * of the given transporter, under the success banner naming it.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} transporterName - the name the summary reads.
 */
export const expectSelectedTransporterUnderAddedBanner = async (
  page,
  transporterName
) => {
  await expect(
    page.getByRole('heading', { name: transportCopy.transporters.title })
  ).toBeVisible()
  await expect(
    page.getByText(transportCopy.transporters.addedBanner.title)
  ).toBeVisible()
  await expect(
    page.getByText(
      transportCopy.transporters.addedBanner.text(
        sentenceCasedTransporterName(transporterName)
      )
    )
  ).toBeVisible()
  await expectSelectedTransporter(page, transporterName)
}
