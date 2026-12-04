import { expect } from '@playwright/test'

import { SET_BASE } from '../src/server/app/sets/germinal-products/set.js'
import { copy as dashboardCopy } from '../src/server/app/sets/germinal-products/journeys/linear/features/dashboard/copy/copy.en.js'
import { countriesOrigin } from '../src/server/app/services/_capture/fixtures.js'
import { copy as addressesCopy } from '../src/server/app/sets/germinal-products/journeys/linear/features/addresses/copy/copy.en.js'
import { copy as originCopy } from '../src/server/app/sets/germinal-products/journeys/linear/features/origin/copy/copy.en.js'
import { copy as commoditiesCopy } from '../src/server/app/sets/germinal-products/journeys/linear/features/commodities/copy/copy.en.js'
import { copy as importReasonCopy } from '../src/server/app/sets/germinal-products/journeys/linear/features/import-reason/copy/copy.en.js'
import { copy as transportCopy } from '../src/server/app/sets/germinal-products/journeys/linear/features/transport/copy/copy.en.js'
import { copy as documentsCopy } from '../src/server/app/sets/germinal-products/journeys/linear/features/documents/copy/copy.en.js'
import { copy as overviewCopy } from '../src/server/app/sets/germinal-products/journeys/linear/features/hub/copy/copy.en.js'
import { copy as reviewCopy } from '../src/server/app/sets/germinal-products/journeys/linear/features/check-answers/copy/copy.en.js'
import { copy as amendCopy } from '../src/server/app/sets/germinal-products/journeys/linear/features/amend/copy/copy.en.js'
import { copy as declarationCopy } from '../src/server/app/sets/germinal-products/journeys/linear/features/declaration/copy/copy.en.js'
import { copy as sharedAppCopy } from '../src/server/app/shared/copy.en.js'
import { copy as confirmationCopy } from '../src/server/app/sets/germinal-products/journeys/linear/features/confirmation/copy/copy.en.js'
import { PARTIES } from '../src/server/app/sets/germinal-products/journeys/linear/features/addresses/parties.js'
import {
  BOS_TAURUS_ROW,
  GERMINAL_CATTLE_CODE
} from '../src/server/app/sets/germinal-products/journeys/linear/features/commodities/test-support.js'
import {
  PURPOSE_IN_INTERNAL_MARKET_LABEL,
  REASON_FOR_IMPORT_LABEL
} from '../src/server/app/services/import-reason-purpose/stub.js'
import { speciesLabel } from '../src/server/app/sets/germinal-products/journeys/linear/features/commodities/species-label.js'
import { searchCommodities } from './commodity-search.js'
import {
  addTransitCountry,
  addressesSection,
  fillAddressSectionFromSameAs,
  searchAddresses,
  backLink,
  chooseMeansOfTransport,
  cancelAndReturnToHub,
  dayLabel,
  errorSummary,
  errorSummaryLinks,
  followErrorLinkToField,
  openDatePicker,
  fillArrivalDetails,
  expectThreeSaveControls,
  saveAndReturnToHub,
  chooseTypeAheadOption,
  expectCaptionAboveHeading,
  expectNoSeriousOrCriticalViolations,
  openPartyPicker,
  paragraphFollowing,
  partyPickerName,
  pickEveryParty,
  pickParty,
  setUploadFile,
  saveAndContinue,
  taskRow,
  values,
  withinFullWidthColumn,
  withoutJavaScript
} from './live-animals-journey.js'
import {
  addDocumentWithCopy,
  chooseTransporterAndSave
} from './documents-and-transport-steps.js'
import { journeyIdFromPageUnder, urlUnderBaseOf } from './set-journey-urls.js'
import { signIn } from './sign-in.js'

export {
  addTransitCountry,
  addressesSection,
  chooseTypeAheadOption,
  fillAddressSectionFromSameAs,
  searchAddresses,
  backLink,
  chooseMeansOfTransport,
  cancelAndReturnToHub,
  dayLabel,
  errorSummary,
  errorSummaryLinks,
  followErrorLinkToField,
  openDatePicker,
  fillArrivalDetails,
  expectThreeSaveControls,
  saveAndReturnToHub,
  expectNoSeriousOrCriticalViolations,
  openPartyPicker,
  paragraphFollowing,
  partyPickerName,
  pickEveryParty,
  pickParty,
  setUploadFile,
  saveAndContinue,
  signIn,
  taskRow,
  expectCaptionAboveHeading,
  values,
  withinFullWidthColumn,
  withoutJavaScript
}

export const france = countriesOrigin.find(({ code }) => code === 'FR')

export const BASE = SET_BASE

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
  await searchCommodities(page, commoditiesCopy.search.searchLabel, 'cattle')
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
  await openIdentification(page)
  await passIdentification(page)
  await expectArrivalDetailsOpen(page)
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

export const answerArrivalDetailsBy = async (page, meansOfTransport) => {
  await fillArrivalDetails(page)
  await chooseMeansOfTransport(page, meansOfTransport)
  await saveAndContinue(page).click()
}

export const answerTransporter = async (page) => {
  await chooseTransporterAndSave(page)
  await expectDocumentsOpen(page)
}

export const passDocuments = async (page) => {
  await saveAndContinue(page).click()
  await expectAddressesOpen(page)
}

export const addDocument = (page, entry) =>
  addDocumentWithCopy(page, entry, documentsCopy)

export const addCheckedDocument = async (page, entry) => {
  await addDocument(page, entry)
  await expect(
    page
      .getByRole('row')
      .filter({ hasText: entry.accompanyingDocumentReference })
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
      name: `${sharedAppCopy.notificationActions.copy.text} ${dashboardCopy.actionHidden(sourceReference)}`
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
