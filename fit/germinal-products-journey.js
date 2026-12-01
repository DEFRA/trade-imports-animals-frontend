import { expect } from '@playwright/test'

import { SET_BASE } from '../src/server/app/sets/germinal-products/set.js'
import { copy as dashboardCopy } from '../src/server/app/sets/germinal-products/journeys/linear/features/dashboard/copy/copy.en.js'
import { countriesOrigin } from '../src/server/app/services/_capture/fixtures.js'
import { copy as addressesCopy } from '../src/server/app/sets/germinal-products/journeys/linear/features/addresses/copy/copy.en.js'
import { copy as originCopy } from '../src/server/app/sets/germinal-products/journeys/linear/features/origin/copy/copy.en.js'
import { copy as commoditiesCopy } from '../src/server/app/sets/germinal-products/journeys/linear/features/commodities/copy/copy.en.js'
import { copy as importReasonCopy } from '../src/server/app/sets/germinal-products/journeys/linear/features/import-reason/copy/copy.en.js'
import {
  BOS_TAURUS_ROW,
  GERMINAL_CATTLE_CODE
} from '../src/server/app/sets/germinal-products/journeys/linear/features/commodities/test-support.js'
import {
  PURPOSE_IN_INTERNAL_MARKET_LABEL,
  REASON_FOR_IMPORT_LABEL
} from '../src/server/app/services/import-reason-purpose/stub.js'
import { speciesLabel } from '../src/server/app/shared/commodity-search-page/species-label.js'
import { searchCommodities } from './commodity-search.js'
import {
  addressesSection,
  fillAddressSectionFromSameAs,
  searchAddresses,
  backLink,
  cancelAndReturnToHub,
  errorSummary,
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
  saveAndContinue,
  taskRow,
  values,
  withinFullWidthColumn,
  withoutJavaScript
} from './live-animals-journey.js'
import { journeyIdFromPageUnder, urlUnderBaseOf } from './set-journey-urls.js'
import { signIn } from './sign-in.js'

export {
  addressesSection,
  chooseTypeAheadOption,
  fillAddressSectionFromSameAs,
  searchAddresses,
  backLink,
  cancelAndReturnToHub,
  errorSummary,
  expectThreeSaveControls,
  saveAndReturnToHub,
  expectNoSeriousOrCriticalViolations,
  openPartyPicker,
  paragraphFollowing,
  partyPickerName,
  pickEveryParty,
  pickParty,
  saveAndContinue,
  signIn,
  taskRow,
  expectCaptionAboveHeading,
  values,
  withinFullWidthColumn,
  withoutJavaScript
}

const france = countriesOrigin.find(({ code }) => code === 'FR')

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

export const answerCommodityDetails = async (page) => {
  await quantityField(page).first().fill('40')
  await saveAndContinue(page).click()
}

export const expectIdentificationOpen = (page) =>
  expect(
    page.getByRole('heading', {
      level: 1,
      name: commoditiesCopy.identification.title
    })
  ).toBeVisible()

export const openIdentification = async (page) => {
  await openCommodityDetails(page)
  await answerCommodityDetails(page)
  await expectIdentificationOpen(page)
}

export const passIdentification = async (page) => {
  await saveAndContinue(page).click()
}

export const openAddresses = async (page) => {
  await openIdentification(page)
  await passIdentification(page)
  await expect(
    page.getByRole('heading', { level: 1, name: addressesCopy.page.title })
  ).toBeVisible()
}
