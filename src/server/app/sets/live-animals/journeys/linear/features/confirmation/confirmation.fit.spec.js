import { expect, test } from '@playwright/test'
import {
  BASE,
  expectNoSeriousOrCriticalViolations,
  journeyIdFromPage,
  journeyUrl,
  signIn,
  startNotification,
  submitCompleteNotification,
  paragraphFollowing,
  urlUnderBase,
  expectDraftReview
} from '../../../../../../../../../fit/live-animals-journey.js'
import { copy } from './copy/copy.en.js'

const expectPanelCopy = async (page) => {
  const reference = journeyIdFromPage(page)
  await expect(
    page.getByRole('heading', { name: copy.panel.title })
  ).toBeVisible()
  await expect(page.getByText(copy.panel.referencePrefix)).toBeVisible()
  await expect(page.getByText(reference, { exact: true })).toBeVisible()
}

const expectPanelBodyIsReferenceOnly = async (page, reference) => {
  await expect(page.locator('.govuk-panel__body')).toHaveText(
    `${copy.panel.referencePrefix}${reference}`
  )
}

const expectOutstandingItems = async (page, items) => {
  const heading = page.getByRole('heading', { name: copy.outstanding.heading })
  const intro = paragraphFollowing(heading)
  await expect(heading).toBeVisible()
  await expect(intro).toHaveText(copy.outstanding.intro)
  await expect(
    intro.locator('xpath=following-sibling::ul[1]').getByRole('listitem')
  ).toHaveText(items)
}

const expectTransportingCopy = async (page) => {
  await expect(
    page.getByRole('heading', { name: copy.transporting.heading })
  ).toBeVisible()
  await expect(page.getByText(copy.transporting.direct)).toBeVisible()
  await expect(page.getByText(copy.transporting.inspection)).toBeVisible()
  await expect(page.getByText(copy.transporting.stay)).toBeVisible()
  for (const item of copy.transporting.stayItems) {
    await expect(page.getByText(item, { exact: true })).toBeVisible()
  }
}

const expectViewOrAmendCopy = async (page) => {
  await expect(
    page.getByRole('heading', { name: copy.viewOrAmend.heading })
  ).toBeVisible()
  await expect(page.getByText(copy.viewOrAmend.body)).toBeVisible()
  await expect(
    page.getByRole('link', { name: copy.viewOrAmend.dashboardLink })
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: copy.viewOrAmend.createButton })
  ).toBeVisible()
}

const expectHelpCopy = async (page) => {
  await expect(
    page.getByRole('heading', { name: copy.help.heading })
  ).toBeVisible()
  await expect(page.getByText(copy.help.importsEmailPrefix)).toBeVisible()
  await expect(
    page.getByRole('link', { name: copy.help.importsEmail, exact: true })
  ).toHaveAttribute('href', `mailto:${copy.help.importsEmail}`)
  await expect(page.getByText(copy.help.technicalHelp)).toBeVisible()
  await expect(page.getByText(copy.help.telephone)).toBeVisible()
  await expect(page.getByText(copy.help.openingHours)).toBeVisible()
  await expect(
    page.getByRole('link', { name: copy.help.customsLink })
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: copy.help.callCharges })
  ).toBeVisible()
}

test.describe('confirmation feature', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('sends an unsubmitted notification through its declaration to its review page', async ({
    page
  }) => {
    await startNotification(page)
    const reviewUrl = journeyUrl(page, 'notification-view')

    const declarationPath = journeyUrl(page, 'declaration')
    const declarationRequest = page.waitForRequest(
      (request) => new URL(request.url()).pathname === declarationPath
    )

    await page.goto(journeyUrl(page, 'confirmation'))
    await declarationRequest

    await expect(page).toHaveURL(reviewUrl)
    await expectDraftReview(page)
  })
})

test.describe('confirmation feature after an ITAHC was uploaded', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test.describe.configure({ timeout: 90000 })

  test('lists only the identifier item as outstanding once an ITAHC is uploaded, ahead of the transporting, view or amend and help sections', async ({
    page
  }) => {
    await submitCompleteNotification(page, { withItahc: true })
    await expect(page).toHaveURL(
      urlUnderBase('/notifications/[^/]+/confirmation')
    )

    await expect(
      page.getByRole('main').getByRole('heading', { level: 2 })
    ).toHaveText([
      copy.outstanding.heading,
      copy.transporting.heading,
      copy.viewOrAmend.heading,
      copy.help.heading
    ])
    await expectOutstandingItems(page, [copy.outstanding.completeIdentifiers])
  })
})

test.describe('submitted confirmation feature', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test.describe.configure({ timeout: 90000 })

  test.beforeEach(async ({ page }) => {
    await submitCompleteNotification(page)
    await expect(page).toHaveURL(
      urlUnderBase('/notifications/[^/]+/confirmation')
    )
  })

  test('renders the notification reference and all feature copy, with only the reference in the panel body and no back link', async ({
    page
  }) => {
    await expectPanelCopy(page)
    await expectPanelBodyIsReferenceOnly(page, journeyIdFromPage(page))
    await expectOutstandingItems(page, [
      copy.outstanding.documents,
      copy.outstanding.completeIdentifiers
    ])
    await expectTransportingCopy(page)
    await expectViewOrAmendCopy(page)
    await expectHelpCopy(page)
    await expect(
      page.getByRole('link', { name: 'Back', exact: true })
    ).toHaveCount(0)
  })

  test('dashboard link returns to the dashboard', async ({ page }) => {
    const dashboardLink = page.getByRole('link', {
      name: copy.viewOrAmend.dashboardLink
    })
    await expect(dashboardLink).toHaveAttribute('href', BASE)

    await dashboardLink.click()

    await expect(page).toHaveURL(BASE)
  })

  test('create-a-new-notification starts a fresh notification', async ({
    page
  }) => {
    const submittedReference = journeyIdFromPage(page)

    await page
      .getByRole('button', { name: copy.viewOrAmend.createButton })
      .click()

    await expect(
      page.getByRole('heading', { name: 'Origin of the import' })
    ).toBeVisible()
    expect(journeyIdFromPage(page)).not.toBe(submittedReference)
  })

  test('has no serious or critical axe violations', async ({ page }) => {
    await expectNoSeriousOrCriticalViolations(page, 'Confirmation')
  })
})
