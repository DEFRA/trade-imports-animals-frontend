import { expect } from '@playwright/test'

import { copy as sharedAppCopy } from '../src/server/app/shared/copy.en.js'

export const formSubmittedBy = async (button) => {
  const formId = await button.getAttribute('form')
  const page = button.page()
  return {
    form: page.locator(`form[id="${formId}"]`),
    submitButtons: page.locator(`button[form="${formId}"]`)
  }
}

export const amendFromList = async (page, reference, { base, copy }) => {
  await page.goto(base)
  await page
    .getByRole('link', { name: `Amend notification ${reference}` })
    .click()
  await expect(
    page.getByRole('heading', { name: copy.title, level: 1 })
  ).toBeVisible()
  await page.getByRole('button', { name: copy.confirmButton }).click()
}

export const deleteFromReview = async (page, confirmationTitle) => {
  await page
    .getByRole('button', {
      name: sharedAppCopy.notificationActions.delete.text,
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
