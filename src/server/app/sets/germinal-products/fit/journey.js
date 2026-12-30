import { randomUUID } from 'node:crypto'
import { expect } from '@playwright/test'

import { SET_BASE } from '../set.js'
import { copy as dashboardCopy } from '../journeys/linear/features/dashboard/copy/copy.en.js'
import { countriesOrigin } from '../../../services/_capture/fixtures.js'
import { copy as addressesCopy } from '../journeys/linear/features/addresses/copy/copy.en.js'
import { copy as originCopy } from '../journeys/linear/features/origin/copy/copy.en.js'
import { copy as commoditiesCopy } from '../journeys/linear/features/commodities/copy/copy.en.js'
import { copy as importReasonCopy } from '../journeys/linear/features/import-reason/copy/copy.en.js'
import { copy as transportCopy } from '../journeys/linear/features/transport/copy/copy.en.js'
import { copy as documentsCopy } from '../journeys/linear/features/documents/copy/copy.en.js'
import { copy as overviewCopy } from '../journeys/linear/features/hub/copy/copy.en.js'
import { copy as reviewCopy } from '../journeys/linear/features/check-answers/copy/copy.en.js'
import { copy as amendCopy } from '../journeys/linear/features/amend/copy/copy.en.js'
import { copy as declarationCopy } from '../journeys/linear/features/declaration/copy/copy.en.js'
import { copy as sharedAppCopy } from '../../../shared/copy.en.js'
import { copy as journeyCopy } from '../journeys/linear/features/journey-copy/copy/copy.en.js'
import { copy as confirmationCopy } from '../journeys/linear/features/confirmation/copy/copy.en.js'
import { PARTIES } from '../journeys/linear/features/addresses/parties.js'
import {
  BOS_TAURUS_ROW,
  GERMINAL_CATTLE_CODE
} from '../journeys/linear/features/commodities/test-support.js'
import {
  PURPOSE_IN_INTERNAL_MARKET_LABEL,
  REASON_FOR_IMPORT_LABEL
} from '../../../services/import-reason-purpose/stub.js'
import { speciesLabel } from '../journeys/linear/features/commodities/species-label.js'
import { copy as pickerCopy } from '../journeys/linear/features/addresses/party-picker/copy/copy.en.js'
import { addUtcMonths, formatDateText } from '../../../lib/validate/calendar.js'
import { PORTS } from '../../../services/ports/stub.js'
import { STUB_BOOK } from '../../../services/address-book/stub/index.js'
import {
  chooseTypeAheadOption,
  saveAndContinue,
  saveAndReturnToHub
} from '../../../../../../fit/page-steps.js'
import {
  journeyIdFromPageUnder,
  urlUnderBaseOf
} from '../../../../../../fit/set-journey-urls.js'
import { signIn } from '../../../../../../fit/sign-in.js'

export { signIn }
export * from '../../../../../../fit/accessibility.js'
export * from '../../../../../../fit/page-steps.js'

export const values = {
  placeOfOrigin: { name: 'Origin Farm' },
  consignor: { name: 'Astra Rosales' },
  consignee: { name: 'British Livestock Ltd' },
  importer: { name: 'Import Co UK' },
  placeOfDestination: { name: 'Tech Imports Ltd' },
  portOfEntry: 'GB ABD',
  meansOfTransport: 'ROAD_VEHICLE',
  transportIdentification: 'FR-892-LK',
  transportDocumentReference: 'CMR-2026-884721',
  commercialTransporter: { name: 'García Livestock Transport SL' }
}

export const france = countriesOrigin.find(({ code }) => code === 'FR')

export const BASE = SET_BASE

export const signInWithOwnTransporterStore = (page) =>
  signIn(page, { organisationId: `fit-${randomUUID()}` })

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

export const chooseMeansOfTransport = (page, meansOfTransport) =>
  page.locator('select#meansOfTransport').selectOption(meansOfTransport)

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

export const cancelAmendLink = (page) =>
  page.locator('.app-journey-strip').getByRole('link', {
    name: sharedAppCopy.journeyStrip.cancelAmend,
    exact: true
  })

export const urlUnderBase = urlUnderBaseOf(BASE)

export const journeyIdFromPage = journeyIdFromPageUnder(BASE)

const expectOriginOpen = async (page) => {
  await expect(page).toHaveURL(urlUnderBase('/notifications/[^/]+/origin'))
  await expect(
    page.getByRole('heading', { name: originCopy.title })
  ).toBeVisible()
}

export const startNotificationFromList = async (page) => {
  await page.goto(BASE)
  await page.getByRole('button', { name: dashboardCopy.startButton }).click()
  await expectOriginOpen(page)
}

export const startNotificationFromStart = async (page) => {
  await page.goto(`${BASE}/start`)
  await expectOriginOpen(page)
}

export const chooseCountryOfOrigin = (page, name) =>
  chooseTypeAheadOption(page, {
    label: originCopy.country.label,
    query: name,
    optionName: name
  })

export const answerOrigin = async (page, countryName) => {
  await chooseCountryOfOrigin(page, countryName)
  await page
    .getByRole('radio', { name: originCopy.regionRequirement.no })
    .check()
  await saveAndContinue(page).click()
  await expectCommoditiesOpen(page)
}

const expectCommoditiesOpen = (page) =>
  expect(
    page.getByRole('heading', { level: 1, name: commoditiesCopy.search.title })
  ).toBeVisible()

export const germinalCattleOption = (page) =>
  page
    .getByRole('group', { name: GERMINAL_CATTLE_CODE })
    .getByRole('checkbox', { name: speciesLabel(BOS_TAURUS_ROW), exact: true })

export const answerCommodities = async (page) => {
  await searchCommodities(page, 'cattle')
  await germinalCattleOption(page).check()
  await saveAndContinue(page).click()
  await expect(
    page.getByRole('heading', { level: 1, name: importReasonCopy.title })
  ).toBeVisible()
}

export const expectCommodityDetailsOpen = (page) =>
  expect(
    page.getByRole('heading', {
      level: 1,
      name: commoditiesCopy.consignmentDetails.title
    })
  ).toBeVisible()

export const answerImportReason = async (page) => {
  await page
    .getByRole('radio', {
      name: REASON_FOR_IMPORT_LABEL.internalMarket,
      exact: true
    })
    .check()
  await page
    .getByRole('radio', {
      name: PURPOSE_IN_INTERNAL_MARKET_LABEL.breeding,
      exact: true
    })
    .check()
  await saveAndContinue(page).click()
  await expectCommodityDetailsOpen(page)
}

export const openCommodityDetails = async (page) => {
  await startNotificationFromList(page)
  await answerOrigin(page, france.name)
  await answerCommodities(page)
  await answerImportReason(page)
}

export const quantityField = (page) =>
  page.getByLabel(commoditiesCopy.consignmentDetails.quantity.label)

export const SEEDED_QUANTITY = '40'

export const answerCommodityDetails = async (page, { temperature } = {}) => {
  await quantityField(page).first().fill(SEEDED_QUANTITY)
  if (temperature) {
    await page.getByRole('radio', { name: temperature }).check()
  }
  await saveAndContinue(page).click()
}

export const expectIdentificationOpen = (page) =>
  expect(
    page.getByRole('heading', {
      level: 1,
      name: commoditiesCopy.identification.title
    })
  ).toBeVisible()

export const openIdentification = async (page, options) => {
  await openCommodityDetails(page)
  await answerCommodityDetails(page, options)
  await expectIdentificationOpen(page)
}

export const passIdentification = async (page) => {
  await saveAndContinue(page).click()
}

export const openAddresses = async (page) => {
  await openArrivalDetails(page)
  await answerTransportAndDocuments(page)
}

export const openOverview = async (page) => {
  const reference = journeyIdFromPage(page)
  await page.goto(`${BASE}/notifications/${reference}`)
  await expect(
    page.getByRole('heading', { name: overviewCopy.title })
  ).toBeVisible()
}

export const DONOR_NAME_OR_ID = 'Donor-7731'

export const identifyEverySpecies = async (page) => {
  await page
    .getByLabel(commoditiesCopy.identification.donorNameOrId.label)
    .first()
    .fill(DONOR_NAME_OR_ID)
  await saveAndContinue(page).click()
}

export const completeNotification = async (
  page,
  { documents = [], temperature } = {}
) => {
  await openIdentification(page, { temperature })
  await identifyEverySpecies(page)
  await expectArrivalDetailsOpen(page)
  await answerTransportAndDocuments(page, { documents })
  await pickEveryParty(page, PARTIES)
}

export const openReview = async (page, options) => {
  await completeNotification(page, options)
  await openOverview(page)
  await page.getByRole('button', { name: overviewCopy.reviewAndSubmit }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: reviewCopy.title })
  ).toBeVisible()
}

export const openDeclaration = async (page, options) => {
  await openReview(page, options)
  await page.getByRole('button', { name: reviewCopy.submit.button }).click()
  await expect(
    page.getByRole('heading', { level: 1, name: declarationCopy.title })
  ).toBeVisible()
}

export const declareAndSubmit = async (page, options) => {
  await openDeclaration(page, options)
  await page
    .getByRole('checkbox', { name: declarationCopy.declarationLabel })
    .check()
  await page
    .getByRole('button', { name: declarationCopy.continueButton })
    .click()
  await expect(
    page.getByRole('heading', { level: 1, name: confirmationCopy.title })
  ).toBeVisible()
}

const expectHeading = (page, name) =>
  expect(page.getByRole('heading', { level: 1, name })).toBeVisible()

export const expectArrivalDetailsOpen = (page) =>
  expectHeading(page, transportCopy.portOfEntry.title)

export const expectTransitCountriesOpen = (page) =>
  expectHeading(page, transportCopy.transitCountries.title)

export const expectTransportersOpen = (page) =>
  expectHeading(page, transportCopy.transporters.title)

export const expectDocumentsOpen = (page) =>
  expectHeading(page, documentsCopy.title)

export const expectAddressesOpen = (page) =>
  expectHeading(page, addressesCopy.page.title)

export const AIR = 'AIRPLANE'

export const ARRIVAL_DATE_IN_WINDOW = formatDateText(
  addUtcMonths(new Date(), 1)
)

const choosePortOfEntry = (page) => {
  const port = PORTS.find(({ code }) => code === values.portOfEntry)
  const optionName = `${port.name} - ${port.code}`
  return chooseTypeAheadOption(page, {
    label: transportCopy.portOfEntry.port.label,
    query: optionName,
    optionName
  })
}

export const fillArrivalDetails = async (page) => {
  await page
    .getByLabel(transportCopy.portOfEntry.arrivalDate.label)
    .fill(ARRIVAL_DATE_IN_WINDOW)
  await choosePortOfEntry(page)
  await chooseMeansOfTransport(page, values.meansOfTransport)
  await page
    .getByLabel(transportCopy.portOfEntry.identification.label)
    .fill(values.transportIdentification)
  await page
    .getByLabel(transportCopy.portOfEntry.documentReference.label)
    .fill(values.transportDocumentReference)
}

export const answerArrivalDetailsBy = async (page, meansOfTransport) => {
  await fillArrivalDetails(page)
  await chooseMeansOfTransport(page, meansOfTransport)
  await saveAndContinue(page).click()
}

export const addTransitCountry = async (page, name) => {
  await chooseTypeAheadOption(page, {
    label: transportCopy.transitCountries.country.label,
    query: name,
    optionName: name
  })
  await page
    .getByRole('button', {
      name: transportCopy.transitCountries.add,
      exact: true
    })
    .click()
  await expect(page.getByRole('cell', { name, exact: true })).toBeVisible()
}

export const answerTransporter = async (page) => {
  await page
    .getByRole('radio', { name: values.commercialTransporter.name })
    .check()
  await saveAndContinue(page).click()
  await expectDocumentsOpen(page)
}

export const openArrivalDetails = async (page) => {
  await openIdentification(page)
  await passIdentification(page)
  await expectArrivalDetailsOpen(page)
}

export const openTransporters = async (page) => {
  await openArrivalDetails(page)
  await answerArrivalDetailsBy(page, AIR)
  await expectTransportersOpen(page)
}

export const openDocuments = async (page) => {
  await openTransporters(page)
  await answerTransporter(page)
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

export const pickEveryParty = async (page, parties) => {
  for (const party of parties) {
    await pickParty(page, party)
  }
}

export const passDocuments = async (page) => {
  await saveAndContinue(page).click()
  await expectAddressesOpen(page)
}

export const documentRowFor = (scope, reference) =>
  scope.getByRole('row').filter({ hasText: reference })

export const fillDocument = async (page, entry) => {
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
}

export const addDocument = async (page, entry) => {
  await fillDocument(page, entry)
  await page.getByRole('button', { name: documentsCopy.addAnother }).click()
}

export const addCheckedDocument = async (page, entry) => {
  await addDocument(page, entry)
  await expect(
    documentRowFor(page, entry.accompanyingDocumentReference)
  ).toContainText(documentsCopy.scanTags.complete, { timeout: 60_000 })
}

export const answerTransportAndDocuments = async (
  page,
  { documents = [] } = {}
) => {
  await answerArrivalDetailsBy(page, AIR)
  await expectTransportersOpen(page)
  await answerTransporter(page)
  for (const entry of documents) {
    await addCheckedDocument(page, entry)
  }
  await passDocuments(page)
}

export const submitCompleteNotification = async (page, options) => {
  await declareAndSubmit(page, options)
  return journeyIdFromPage(page)
}

export const changeAnswerInAnotherTab = async (page, reference) => {
  const other = await page.context().newPage()
  await other.goto(notificationUrl(reference, 'origin'))
  await other
    .getByLabel(originCopy.internalReference.label)
    .fill('CHANGED-IN-ANOTHER-TAB')
  await saveAndContinue(other).click()
  await expect(other).not.toHaveURL(urlUnderBase('/notifications/[^/]+/origin'))
  await other.close()
}

export const notificationUrl = (reference, slug) =>
  slug
    ? `${BASE}/notifications/${reference}/${slug}`
    : `${BASE}/notifications/${reference}`

export const openNotificationView = async (page, reference) => {
  await page.goto(notificationUrl(reference, 'notification-view'))
  await expect(
    page.getByRole('heading', { level: 1, name: reference, exact: true })
  ).toBeVisible()
}

export const expectNotificationListOpen = async (page) => {
  await expect(page).toHaveURL(new RegExp(`${BASE}(\\?.*)?$`))
  await expect(
    page.getByRole('heading', { name: dashboardCopy.notificationsHeading })
  ).toBeVisible()
}

export const copyFromList = (page, sourceReference) =>
  page
    .getByRole('button', {
      name: `${journeyCopy.notificationActions.copy.text} ${dashboardCopy.actionHidden(sourceReference)}`
    })
    .click()

export const GERMINAL_COMMODITY_SUMMARY = `${GERMINAL_CATTLE_CODE} (${BOS_TAURUS_ROW.speciesLatinName})`

export const expectActionSummary = async (page, labels, reference) => {
  await expect(page.locator('.govuk-summary-list__key')).toHaveText([
    labels.referenceNumberLabel,
    labels.commodityLabel,
    labels.numberLabel,
    labels.originLabel
  ])
  await expect(page.locator('.govuk-summary-list__value')).toHaveText([
    reference,
    GERMINAL_COMMODITY_SUMMARY,
    SEEDED_QUANTITY,
    france.name
  ])
}

export const startAmendment = async (page, reference) => {
  await openNotificationView(page, reference)
  await page
    .getByRole('button', { name: reviewCopy.viewHeader.amend, exact: true })
    .click()
  await page.getByRole('button', { name: amendCopy.confirmButton }).click()
}

export const AMENDED_ORIGIN = countriesOrigin.find(
  ({ code }) => code === 'AT'
).name

export const changeOriginOnAmendment = async (page, countryName) => {
  await page
    .getByRole('link', {
      name: new RegExp(`^Change ${reviewCopy.hidden.cards.originOfImport}`)
    })
    .click()
  await chooseCountryOfOrigin(page, countryName)
  await saveAndContinue(page).click()
  await expectCommoditiesOpen(page)
}

export const summaryRowOf = (page, key) =>
  page
    .locator('.govuk-summary-list__row')
    .filter({ has: page.locator('dt', { hasText: key }) })

export const continueTransporterType = (page) =>
  page.getByRole('button', {
    name: transportCopy.transporterAdd.continueButton,
    exact: true
  })

const addTransporterFromList = async (page) => {
  await page
    .getByRole('button', { name: transportCopy.transporters.add })
    .click()
  await expect(
    page.getByRole('heading', { name: transportCopy.transporterAdd.title })
  ).toBeVisible()
}

export const openTransporterType = async (page) => {
  await openTransporters(page)
  await addTransporterFromList(page)
}

/**
 * From the transporter list, presses Add a transporter, chooses a transporter
 * type and continues to that type's own add form.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} transporterType - `Commercial` or `Private`.
 */
export const addTransporterOfTypeFromList = async (page, transporterType) => {
  await addTransporterFromList(page)
  await page
    .getByRole('radio', {
      name: transportCopy.transporterAdd.options[transporterType].text
    })
    .check()
  await continueTransporterType(page).click()
}

export const openTransporterFormOfTypeOnNewNotification = async (
  page,
  transporterType
) => {
  await openTransporters(page)
  await addTransporterOfTypeFromList(page, transporterType)
}

export const journeyUrl = (page, slug = '') =>
  notificationUrl(journeyIdFromPage(page), slug)

/**
 * Saves the transporter list with its pick, returns to the overview and
 * expects the list to open again with that transporter chosen.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{ name: string }} transporter - the picked transporter.
 */
export const saveAndExpectTransporterChosen = async (page, transporter) => {
  await saveAndReturnToHub(page).click()
  await expectHeading(page, overviewCopy.title)
  await page.goto(journeyUrl(page, 'transporters'))
  await expect(
    page.getByRole('radio', { name: transporter.name })
  ).toBeChecked()
}

export const expectTransporterListShowsAddedBanner = async (page, name) => {
  await expectTransportersOpen(page)
  await expect(
    page.getByText(transportCopy.transporters.addedBanner.title)
  ).toBeVisible()
  await expect(
    page.getByText(transportCopy.transporters.addedBanner.text(name), {
      exact: true
    })
  ).toBeVisible()
}

export const expectAddedTransporterFirstAndChosen = async (
  page,
  { name, cellText }
) => {
  await expectTransporterListShowsAddedBanner(page, name)
  const firstRow = page
    .getByRole('row')
    .filter({ has: page.getByRole('radio') })
    .first()
  await expect(
    firstRow.getByRole('cell', { name: cellText, exact: true })
  ).toBeVisible()
  await expect(firstRow.getByRole('radio')).toBeChecked()
}

export const removeButtonIn = (container, documentNumber) =>
  container.getByRole('button', {
    name: `${documentsCopy.remove} ${documentsCopy.removeHidden(documentNumber)}`,
    exact: true
  })

export const removeDocument = async (page, documentNumber) => {
  await removeButtonIn(page, documentNumber).click()
  await expect(
    page.getByRole('heading', { name: documentsCopy.title, level: 1 })
  ).toBeVisible()
}

export const openDocumentsFromOverview = async (page) => {
  await openOverview(page)
  await page
    .getByRole('link', { name: overviewCopy.rows.documents.title })
    .click()
  await expectDocumentsOpen(page)
}
