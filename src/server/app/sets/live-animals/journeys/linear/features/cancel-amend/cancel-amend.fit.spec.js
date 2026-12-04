import { expect, test } from '@playwright/test'
import {
  amendFromList,
  cancelAmendLink
} from '../../../../../../../../../fit/notification-actions.js'
import {
  amendChangeOriginAndOpenCancel,
  amendTarget,
  BASE,
  expectNoSeriousOrCriticalViolations,
  journeyIdFromPage,
  journeyStrip,
  notificationReferenceHeading,
  openReviewFromHub,
  saveAndReturnToHub,
  signIn,
  submitCompleteNotification,
  values,
  viewHeaderTag,
  withoutJavaScript
} from '../../../../../../../../../fit/live-animals-journey.js'
import { copy as checkAnswersCopy } from '../check-answers/copy/copy.en.js'
import { copy as dashboardCopy } from '../dashboard/copy/copy.en.js'
import { copy as sharedCopy } from '../../../../../../shared/copy.en.js'
import { copy } from './copy/copy.en.js'

const TAG = '.govuk-tag'
const goBackLink = (page) =>
  page.getByRole('link', { name: copy.goBackLink, exact: true })

const expectAmendStrip = async (page) => {
  await expect(journeyStrip(page).locator(TAG)).toHaveText(
    sharedCopy.journeyStrip.amend
  )
  await expect(cancelAmendLink(page)).toBeVisible()
}

test.describe('cancel-amend feature', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    const reference = await submitCompleteNotification(page, {
      withItahc: true
    })
    await amendChangeOriginAndOpenCancel(page, reference)
  })

  test('the whole content is the question, the confirm button and Go back, with nothing above the heading', async ({
    page
  }) => {
    const contentColumn = page.locator('.govuk-grid-column-two-thirds')
    const heading = page.getByRole('heading', { name: copy.title, level: 1 })

    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    await expect(contentColumn.locator('> *')).toHaveCount(2)
    await expect(contentColumn.locator('> form')).toHaveCount(1)
    await expect(
      contentColumn.locator('> form .govuk-button-group > *')
    ).toHaveCount(2)
    await expect(contentColumn).toHaveText(
      `${copy.title} ${copy.confirmButton} ${copy.goBackLink}`
    )
    await expect(goBackLink(page)).toHaveAttribute(
      'href',
      /\/notifications\/[^/]+\/notification-view$/
    )
    await expect(
      page.getByRole('link', { name: 'Back', exact: true })
    ).toHaveCount(0)

    const beforeTitle = heading.locator('xpath=preceding-sibling::*')
    await expect(beforeTitle).toHaveCount(0)
  })

  test('Go back keeps the amendment and its changed value', async ({
    page
  }) => {
    await goBackLink(page).click()

    await expect(
      page.getByRole('heading', { name: checkAnswersCopy.resubmittingTitle })
    ).toBeVisible()
    await expectAmendStrip(page)
    await expect(page.getByText('DiscardMe99', { exact: true })).toBeVisible()
  })

  test('Cancel amend on a question page opens the confirmation page', async ({
    page
  }) => {
    await page.goto(`${BASE}/notifications/${journeyIdFromPage(page)}/origin`)
    await expectAmendStrip(page)

    await cancelAmendLink(page).click()

    await expect(page).toHaveURL(/\/cancel-amend(?:\?from=[^#]*)?$/)
    await expect(page.getByRole('heading', { name: copy.title })).toBeVisible()
    await expect(journeyStrip(page)).toHaveCount(0)
  })

  test('confirmation opens the notification view showing it Submitted with no banner above the reference', async ({
    page
  }) => {
    await page.getByRole('button', { name: copy.confirmButton }).click()

    const referenceHeading = notificationReferenceHeading(page)
    await expect(referenceHeading).toBeVisible()
    await expect(
      referenceHeading.locator('xpath=preceding-sibling::*')
    ).toHaveCount(0)
    await expect(
      viewHeaderTag(page, sharedCopy.journeyStrip.submitted)
    ).toBeVisible()
    await expect(page.getByText('DiscardMe99', { exact: true })).toHaveCount(0)
    await expect(
      page.getByText(values.internalReferenceNumber, { exact: true })
    ).toBeVisible()
    await expect(page.getByRole('link', { name: /^Change/ })).toHaveCount(0)
  })

  test('Back from the restored submitted view opens the notification list', async ({
    page
  }) => {
    await page.getByRole('button', { name: copy.confirmButton }).click()
    await expect(
      viewHeaderTag(page, sharedCopy.journeyStrip.submitted)
    ).toBeVisible()

    await page.getByRole('link', { name: 'Back', exact: true }).click()

    await expect(page).toHaveURL(BASE)
    await expect(
      page.getByRole('heading', { name: dashboardCopy.notificationsHeading })
    ).toBeVisible()
  })

  test('opening the cancel-amendment address again once the amendment has been cancelled opens the notification list', async ({
    page
  }) => {
    await page.getByRole('button', { name: copy.confirmButton }).click()
    await expect(
      viewHeaderTag(page, sharedCopy.journeyStrip.submitted)
    ).toBeVisible()
    const reference = journeyIdFromPage(page)

    await page.goto(`${BASE}/notifications/${reference}/cancel-amend`)

    await expect(page).toHaveURL(BASE)
    await expect(
      page.getByRole('heading', { name: dashboardCopy.notificationsHeading })
    ).toBeVisible()
  })

  test('confirmation page has no serious or critical axe violations', async ({
    page
  }) => {
    await expectNoSeriousOrCriticalViolations(page, 'Cancel amendment')
  })

  test('restored submitted review has no serious or critical axe violations', async ({
    page
  }) => {
    await page.getByRole('button', { name: copy.confirmButton }).click()
    await expect(
      viewHeaderTag(page, sharedCopy.journeyStrip.submitted)
    ).toBeVisible()

    await expectNoSeriousOrCriticalViolations(
      page,
      'Read-only submitted check answers'
    )
  })
})

test.describe('amend review', () => {
  test('Continue on an incomplete amendment shows There is a problem, naming the unfinished card', async ({
    page
  }) => {
    await signIn(page)
    const reference = await submitCompleteNotification(page, {
      withItahc: true
    })
    await amendFromList(page, reference, amendTarget)
    await page.goto(`${BASE}/notifications/${reference}/port-of-entry`)
    await page.getByLabel('Arrival date at port of entry').fill('')
    await saveAndReturnToHub(page).click()
    await openReviewFromHub(page)
    await expect(
      page.getByRole('heading', { name: sharedCopy.errorSummary.title })
    ).toHaveCount(0)

    await page
      .getByRole('button', { name: checkAnswersCopy.submit.button })
      .click()

    await expect(page).toHaveURL(/\/notification-view\?refused=1$/)
    await expect(
      page.getByRole('heading', { name: sharedCopy.errorSummary.title })
    ).toBeVisible()
    await expect(
      page.getByRole('link', {
        name: checkAnswersCopy.errors.cards.arrivalDetails
      })
    ).toBeVisible()
    await expectAmendStrip(page)
  })
})

test.describe('cancel-amend feature without JavaScript', () => {
  test('the status bar Cancel amend reaches the confirmation and Yes restores Submitted', async ({
    page,
    browser
  }) => {
    await signIn(page)
    const reference = await submitCompleteNotification(page, {
      withItahc: true
    })
    await amendFromList(page, reference, amendTarget)
    await withoutJavaScript(page, browser, async (noJs) => {
      await noJs.goto(`${BASE}/notifications/${reference}/origin`)
      await cancelAmendLink(noJs).click()
      await expect(noJs).toHaveURL(/\/cancel-amend(?:\?from=[^#]*)?$/)
      await noJs.getByRole('button', { name: copy.confirmButton }).click()

      await expect(noJs).toHaveURL(/\/notification-view\?cancelled=1$/)
      await expect(
        viewHeaderTag(noJs, sharedCopy.journeyStrip.submitted)
      ).toBeVisible()
    })
  })
})
