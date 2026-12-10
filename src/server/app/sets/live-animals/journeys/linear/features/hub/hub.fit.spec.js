import { expect, test } from '@playwright/test'
import {
  BASE,
  BOS_TAURUS_ROW,
  PHONE_VIEWPORT,
  fillArrivalDetails,
  answerCountryOfOrigin,
  answerWhatYouAreImportingFromOverview,
  completeAnswerSections,
  expectNoHorizontalOverflow,
  expectNoSeriousOrCriticalViolations,
  expectStyle,
  govukPrimaryButtonStyleOf,
  measureReferenceElement,
  errorSummaryLinks,
  openReviewFromHub,
  saveAndContinue,
  saveAndReturnToHub,
  signIn,
  startNotification,
  backLink,
  expectDraftReview,
  taskRow
} from '../../../../../../../../../fit/live-animals-journey.js'
import { copy as commoditiesCopy } from '../commodities/copy/copy.en.js'
import { copy as transportCopy } from '../transport/copy/copy.en.js'
import { copy as checkAnswersCopy } from '../check-answers/copy/copy.en.js'
import { copy } from './copy/copy.en.js'
import { copy as sharedCopy } from '../../../../../../shared/copy.en.js'

const ANIMALS = '25'
const PACKAGES = '5'

const commodityTotalsRegion = (page) =>
  page.getByRole('region', { name: copy.commodityTotals.heading, exact: true })

const taskListRegion = (page) =>
  page.getByRole('region', { name: copy.taskListHeading, exact: true })

const sectionRegion = (page, groupId) =>
  taskListRegion(page).getByRole('region', {
    name: copy.groups[groupId],
    exact: true
  })

const expectEveryTaskIsCompleteOrToDo = async (page) => {
  const region = taskListRegion(page)
  const statuses = region
    .getByText(copy.statuses.complete, { exact: true })
    .or(region.getByText(copy.statuses.toDo, { exact: true }))
  await expect(statuses).toHaveCount(await region.getByRole('link').count())
}

const selectCommodityAndOpenDetails = async (page) => {
  await startNotification(page)
  await answerCountryOfOrigin(page)
  await answerWhatYouAreImportingFromOverview(page, BOS_TAURUS_ROW)
  await page
    .getByRole('link', {
      name: copy.rows.consignmentDetails.title,
      exact: true
    })
    .click()
  await expect(
    page.getByRole('heading', {
      name: commoditiesCopy.consignmentDetails.title
    })
  ).toBeVisible()
}

const expectHub = (page) =>
  expect(page.getByRole('heading', { name: copy.title })).toBeVisible()

const openHubWithCommodityTotals = async (page) => {
  await selectCommodityAndOpenDetails(page)
  await page.getByLabel('Number of animals').fill(ANIMALS)
  await page.getByLabel('Number of packages (when required)').fill(PACKAGES)
  await saveAndReturnToHub(page).click()
  await expectHub(page)
}

const openHubOwingTheCommodityNumbers = async (page) => {
  await selectCommodityAndOpenDetails(page)
  await page
    .getByRole('link', { name: sharedCopy.saveActions.cancelAndReturnToHub })
    .click()
  await expectHub(page)
}

const totalBoxes = (page) => commodityTotalsRegion(page).getByRole('region')

const expectTotalBoxes = async (page, animals, packages) => {
  const boxes = totalBoxes(page)
  await expect(boxes).toHaveCount(2)
  await expect(boxes.nth(0)).toHaveAccessibleName(
    copy.commodityTotals.animalsRegionLabel
  )
  await expect(boxes.nth(0).locator('> *')).toHaveText([
    animals,
    copy.commodityTotals.animalsLabel,
    copy.commodityTotals.animalsCaption
  ])
  await expect(boxes.nth(1)).toHaveAccessibleName(
    copy.commodityTotals.packagesRegionLabel
  )
  await expect(boxes.nth(1).locator('> *')).toHaveText(
    packages === null
      ? [
          copy.commodityTotals.packagesLabel,
          copy.commodityTotals.packagesCaption
        ]
      : [
          packages,
          copy.commodityTotals.packagesLabel,
          copy.commodityTotals.packagesCaption
        ]
  )
}

test.describe('hub feature', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('renders navigation copy and the task statuses of a newly entered journey', async ({
    page
  }) => {
    await startNotification(page)

    await expect(page.getByRole('heading', { name: copy.title })).toBeVisible()
    for (const caption of Object.values(copy.groups)) {
      await expect(page.getByRole('heading', { name: caption })).toBeVisible()
    }

    const origin = taskRow(page, copy.rows.origin.title)
    await expect(
      origin.getByRole('link', { name: copy.rows.origin.title })
    ).toBeVisible()
    await expect(origin).toContainText(copy.statuses.complete)

    const commodities = taskRow(page, copy.rows.commodities.title)
    await expect(commodities).toContainText(copy.statuses.toDo)
    await expect(
      commodities.getByRole('link', { name: copy.rows.commodities.title })
    ).toBeVisible()

    const consignmentDetails = taskRow(page, copy.rows.consignmentDetails.title)
    await expect(consignmentDetails).toContainText(copy.statuses.toDo)
    await expect(
      consignmentDetails.getByRole('link', {
        name: copy.rows.consignmentDetails.title
      })
    ).toBeVisible()
  })

  test('the task list is headed "Notification task list" over the five numbered design sections in order, with nothing after them', async ({
    page
  }) => {
    await startNotification(page)

    await expect(
      page.getByRole('heading', { level: 2, name: copy.taskListHeading })
    ).toBeVisible()

    await expect(
      taskListRegion(page).getByRole('heading', { level: 3 })
    ).toHaveText(Object.values(copy.groups))
  })

  test('the task list is a region of one named region per numbered section, each holding its heading and one task list, with Main import reason under About the consignment', async ({
    page
  }) => {
    await startNotification(page)

    await expect(taskListRegion(page).getByRole('region')).toHaveCount(
      Object.keys(copy.groups).length
    )
    for (const [groupId, caption] of Object.entries(copy.groups)) {
      const section = sectionRegion(page, groupId)
      await expect(section.getByRole('heading', { level: 3 })).toHaveText(
        caption
      )
      await expect(section.getByRole('list')).toHaveCount(1)
    }
    await expect(
      sectionRegion(page, 'about-the-consignment').getByRole('link')
    ).toContainText([copy.rows.importReason.title])
  })

  test('every task the hub shows opens before a commodity is chosen', async ({
    page
  }) => {
    await startNotification(page)

    const openFromTheStart = [
      copy.rows.origin,
      copy.rows.commodities,
      copy.rows.importReason,
      copy.rows.consignmentDetails,
      copy.rows.additionalDetails,
      copy.rows.arrivalDetails,
      copy.rows.transporter,
      copy.rows.addresses,
      copy.rows.documents
    ]

    for (const row of openFromTheStart) {
      await expect(
        taskRow(page, row.title).getByRole('link', { name: row.title }),
        `"${row.title}" has no way in`
      ).toBeVisible()
    }

    await expectEveryTaskIsCompleteOrToDo(page)
  })

  test('saving arrival details with only the country of origin answered opens What are you importing?', async ({
    page
  }) => {
    await startNotification(page)

    await page
      .getByRole('link', { name: copy.rows.arrivalDetails.title, exact: true })
      .click()

    await expect(
      page.getByRole('heading', { name: transportCopy.portOfEntry.title })
    ).toBeVisible()

    await fillArrivalDetails(page)
    await saveAndContinue(page).click()

    await expect(
      page.getByRole('heading', { name: commoditiesCopy.search.title })
    ).toBeVisible()
  })

  test('the commodity details task opens the commodity question while nothing is chosen', async ({
    page
  }) => {
    await startNotification(page)

    await page
      .getByRole('link', {
        name: copy.rows.consignmentDetails.title,
        exact: true
      })
      .click()

    await expect(
      page.getByRole('heading', { name: commoditiesCopy.search.title })
    ).toBeVisible()
  })

  test('overview: when no commodity is chosen, the animal identification row is absent', async ({
    page
  }) => {
    await startNotification(page)

    await expect(
      taskRow(page, copy.rows.animalIdentification.title)
    ).toHaveCount(0)
    await expect(
      page.getByRole('heading', {
        name: copy.groups['description-of-the-goods']
      })
    ).toBeVisible()
  })

  test('overview: when a commodity carrying identifiers is chosen, the animal identification row appears', async ({
    page
  }) => {
    await openHubWithCommodityTotals(page)

    const identification = taskRow(page, copy.rows.animalIdentification.title)
    await expect(identification).toHaveCount(1)
    await expect(
      identification.getByRole('link', {
        name: copy.rows.animalIdentification.title
      })
    ).toBeVisible()
  })

  test('overview: the second section lists identification above the additional details', async ({
    page
  }) => {
    await openHubWithCommodityTotals(page)

    await expect(
      sectionRegion(page, 'description-of-the-goods').getByRole('link')
    ).toHaveText([
      copy.rows.consignmentDetails.title,
      copy.rows.animalIdentification.title,
      copy.rows.additionalDetails.title
    ])
  })

  test('overview: only the consignment addresses row carries a hint', async ({
    page
  }) => {
    await openHubWithCommodityTotals(page)

    const statusPattern = `(${copy.statuses.complete}|${copy.statuses.toDo})`
    const links = taskListRegion(page).getByRole('link')
    await expect(
      links.filter({ hasText: copy.rows.addresses.title })
    ).toHaveAccessibleDescription(
      new RegExp(`^${copy.rows.addresses.hint} ${statusPattern}$`)
    )
    for (const link of await links
      .filter({ hasNotText: copy.rows.addresses.title })
      .all()) {
      await expect(link).toHaveAccessibleDescription(
        new RegExp(`^${statusPattern}$`)
      )
    }
  })

  test('overview has no back link and returns to the dashboard', async ({
    page
  }) => {
    await startNotification(page)

    await expect(backLink(page)).toHaveCount(0)
    await expect(
      page.getByRole('button', { name: copy.returnToDashboard })
    ).toHaveAttribute('href', BASE)

    await page.getByRole('button', { name: copy.returnToDashboard }).click()

    await expect(page).toHaveURL(BASE)
  })
})

test.describe('hub feature — the Commodity details row', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('stands as its own task, linking to the consignment-details page', async ({
    page
  }) => {
    await openHubOwingTheCommodityNumbers(page)

    const details = taskRow(page, copy.rows.consignmentDetails.title)
    await expect(
      details.getByRole('link', { name: copy.rows.consignmentDetails.title })
    ).toHaveAttribute('href', /\/consignment-details\?from=overview$/)
    await expect(details).toContainText(copy.statuses.toDo)
    await expect(taskRow(page, copy.rows.commodities.title)).toContainText(
      copy.statuses.complete
    )

    await expectNoSeriousOrCriticalViolations(page, 'Partly-complete hub')
  })

  test('reads Complete once the numbers are saved, leaving the other rows alone', async ({
    page
  }) => {
    await openHubWithCommodityTotals(page)

    await expect(
      taskRow(page, copy.rows.consignmentDetails.title)
    ).toContainText(copy.statuses.complete)
    await expect(taskRow(page, copy.rows.commodities.title)).toContainText(
      copy.statuses.complete
    )
    await expect(
      taskRow(page, copy.rows.additionalDetails.title)
    ).toContainText(copy.statuses.toDo)
  })
})

test.describe('hub feature — the Review and submit button', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('opens the review from a notification with only the origin answered', async ({
    page
  }) => {
    await startNotification(page)

    await expect(
      page.getByRole('button', { name: copy.reviewAndSubmit })
    ).toHaveAttribute(
      'href',
      /\/notifications\/[^/]+\/notification-view\?from=overview$/
    )

    await openReviewFromHub(page)

    await expectDraftReview(page)
  })

  test('leads the secondary Return to dashboard button, with no task shut as Cannot start yet', async ({
    page
  }) => {
    await startNotification(page)

    await expect(page.getByRole('main').getByRole('button')).toHaveText([
      copy.reviewAndSubmit,
      copy.returnToDashboard
    ])
    await expectStyle(
      page.getByRole('button', { name: copy.reviewAndSubmit }),
      await govukPrimaryButtonStyleOf(page)
    )
    const secondaryButtonStyle = await measureReferenceElement(page, {
      tagName: 'button',
      className: 'govuk-button govuk-button--secondary',
      properties: ['background-color']
    })
    await expectStyle(
      page.getByRole('button', { name: copy.returnToDashboard }),
      secondaryButtonStyle
    )
    await expectEveryTaskIsCompleteOrToDo(page)
  })

  test('opens the review once every answer section is complete', async ({
    page
  }) => {
    test.slow()
    await startNotification(page)
    await completeAnswerSections(page)

    await openReviewFromHub(page)

    await expectDraftReview(page)
  })

  test('a single-species notification with no identifier saved leaves identification to do and the review names it', async ({
    page
  }) => {
    test.slow()
    await startNotification(page)
    await completeAnswerSections(page, { skipAnimalIdentification: true })

    const identification = taskRow(page, copy.rows.animalIdentification.title)
    await expect(identification).toContainText(copy.statuses.toDo)

    await openReviewFromHub(page)

    await expect(
      errorSummaryLinks(
        page,
        checkAnswersCopy.errors.cards.animalIdentification,
        {
          exact: true
        }
      )
    ).toHaveCount(1)
  })

  test('hub with nothing but the origin answered has no serious or critical axe violations', async ({
    page
  }) => {
    await startNotification(page)

    await expect(
      page.getByRole('heading', { name: copy.commodityTotals.heading })
    ).toBeVisible()

    await expectNoSeriousOrCriticalViolations(page, 'Hub')
  })
})

test.describe('hub feature — commodity totals', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('both boxes read 0 before a commodity is added', async ({ page }) => {
    await startNotification(page)

    await expect(
      page.getByRole('heading', {
        level: 2,
        name: copy.commodityTotals.heading
      })
    ).toBeVisible()

    await expectTotalBoxes(page, '0', '0')
  })

  test('each box reads as the number, then the label, then the caption', async ({
    page
  }) => {
    await openHubWithCommodityTotals(page)

    await expectTotalBoxes(page, ANIMALS, PACKAGES)

    await expect(
      page.getByRole('heading', {
        level: 2,
        name: copy.commodityTotals.heading
      })
    ).toBeVisible()
    await expect(
      page.getByRole('heading', {
        level: 3,
        name: copy.commodityTotals.animalsLabel
      })
    ).toBeVisible()
    await expect(
      page.getByRole('heading', {
        level: 3,
        name: copy.commodityTotals.packagesLabel
      })
    ).toBeVisible()
  })

  test('the boxes hold no link and no button', async ({ page }) => {
    await openHubWithCommodityTotals(page)

    const boxes = totalBoxes(page)
    await expect(boxes).toHaveCount(2)
    await expect(boxes.getByRole('link')).toHaveCount(0)
    await expect(boxes.getByRole('button')).toHaveCount(0)
  })

  test('the boxes stack with no horizontal overflow on a small screen', async ({
    page
  }) => {
    await page.setViewportSize(PHONE_VIEWPORT)
    await openHubWithCommodityTotals(page)

    const boxes = totalBoxes(page)
    await expect(boxes).toHaveCount(2)
    const first = await boxes.nth(0).boundingBox()
    const second = await boxes.nth(1).boundingBox()

    expect(second.y).toBeGreaterThanOrEqual(first.y + first.height)

    await expectNoHorizontalOverflow(page.locator('html'), 'Hub')
  })

  test('hub showing commodity totals has no serious or critical axe violations', async ({
    page
  }) => {
    await openHubWithCommodityTotals(page)

    await expect(
      page.getByRole('heading', { name: copy.commodityTotals.heading })
    ).toBeVisible()

    await expectNoSeriousOrCriticalViolations(page, 'Hub with commodity totals')
  })

  test('the Packages/boxes region shows no figure, and Animals reads 0, on a notification whose line holds no number of packages', async ({
    page
  }) => {
    await openHubOwingTheCommodityNumbers(page)

    await expectTotalBoxes(page, '0', null)
  })
})
