import { expect } from '@playwright/test'

import { SET_BASE } from '../src/server/app/sets/germinal-products/set.js'
import { copy as dashboardCopy } from '../src/server/app/sets/germinal-products/journeys/linear/features/dashboard/copy/copy.en.js'
import { copy as originCopy } from '../src/server/app/sets/germinal-products/journeys/linear/features/origin/copy/copy.en.js'
import {
  backLink,
  chooseTypeAheadOption,
  expectNoSeriousOrCriticalViolations,
  saveAndContinue,
  taskRow
} from './live-animals-journey.js'
import { journeyIdFromPageUnder, urlUnderBaseOf } from './set-journey-urls.js'
import { signIn } from './sign-in.js'

export {
  backLink,
  expectNoSeriousOrCriticalViolations,
  saveAndContinue,
  signIn,
  taskRow
}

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
}
