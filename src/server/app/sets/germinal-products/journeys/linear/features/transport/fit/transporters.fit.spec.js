import { expect, test } from '@playwright/test'
import {
  backLink,
  continueTransporterType,
  errorSummary,
  errorSummaryLinks,
  expectCaptionAboveHeading,
  expectDocumentsOpen,
  expectTransportersOpen,
  journeyFormOf,
  openTransporters,
  openTransporterType,
  saveAndContinue,
  saveAndReturnToHub,
  signIn,
  values
} from '../../../../../../../../../../fit/germinal-products-journey.js'
import {
  APPROVED,
  COMMERCIAL,
  NEW,
  PRIVATE,
  parties
} from '../../../../../../../services/transporters/index.js'
import { addressSummary } from '../../../../../../../shared/address-summary.js'
import { copy as sharedCopy } from '../../../../../../../shared/copy.en.js'
import {
  fillCommercialTransporter,
  fillPrivateTransporter,
  validCommercialTransporter,
  validPrivateTransporter
} from '../../../../../../../../../../fit/transporter-forms.js'
import { CYA_SLUG } from '../../../../../../../shared/kit.js'
import { copy as captionCopy } from '../../../flow/section-captions/copy/copy.en.js'
import { copy } from '../copy/copy.en.js'
import { sentenceCasedTransporterName } from '../transporter-add-session.js'

const NO_MATCH_TERM = 'no such transporter'

const transporterRecords = parties()
const approvedRecord = transporterRecords.find(
  (record) => record.status === APPROVED
)
const newRecord = transporterRecords.find((record) => record.status === NEW)
const commercialRecord = transporterRecords.find(
  (record) => record.type === COMMERCIAL && record.approvalNumber
)
const privateRecord = transporterRecords.find(
  (record) => record.type === PRIVATE
)

const transporterRow = (page, name) =>
  page
    .getByRole('row')
    .filter({ has: page.getByRole('cell', { name, exact: true }) })

const searchBoxOf = (page) =>
  page.getByLabel(copy.transporters.search.label, { exact: true })

const searchTransporters = async (page, term) => {
  await searchBoxOf(page).fill(term)
  await page
    .getByRole('button', { name: copy.transporters.search.button, exact: true })
    .click()
}

const chosenTransporters = (page) =>
  page.locator('input[name="transporter"]:checked')

const noMatchesMessageOf = (page) =>
  page
    .getByRole('group', { name: copy.transporters.resultsHeading })
    .getByText(copy.transporters.noMatches, { exact: true })

const expectOnlyRecordListed = async (page, shown, hidden) => {
  await expect(transporterRow(page, shown.name)).toHaveCount(1)
  await expect(transporterRow(page, hidden.name)).toHaveCount(0)
}

const expectAddedBannerNaming = async (page, name) => {
  await expect(
    page.getByText(copy.transporters.addedBanner.title)
  ).toBeVisible()
  await expect(
    page.getByText(
      copy.transporters.addedBanner.text(sentenceCasedTransporterName(name)),
      { exact: true }
    )
  ).toBeVisible()
}

const addTransporterOfType = async (page, optionText, details, fill) => {
  await openTransporterType(page)
  await page.getByRole('radio', { name: optionText }).check()
  await continueTransporterType(page).click()
  await expect(page.getByRole('heading', { name: details.title })).toBeVisible()
  await fill(page)
  await saveAndContinue(page).click()
  await expectTransportersOpen(page)
}

const transporterTypeOptions = (page) =>
  page.locator('input[name="transporterType"]')

const expectRefusedWithTypeRequired = async (page) => {
  const message = copy.transporterAdd.errors.transporterTypeRequired
  const link = errorSummaryLinks(page, message)
  await expect(link).toBeVisible()

  const radios = page.getByRole('group', { name: copy.transporterAdd.title })
  await expect(radios).toHaveAccessibleDescription(`Error: ${message}`)
  const inlineMessage = page.locator('.govuk-error-message')
  expect((await inlineMessage.boundingBox()).y).toBeLessThan(
    (await transporterTypeOptions(page).first().boundingBox()).y
  )

  await link.click()
  await expect(transporterTypeOptions(page).first()).toBeFocused()
}

test.describe('germinal transporters', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('heads the transporter list with its caption and offers a transporter to add', async ({
    page
  }) => {
    await openTransporters(page)

    await expectCaptionAboveHeading(page, {
      captionText: captionCopy.sections.transportAndArrival,
      headingName: copy.transporters.title
    })
    await expect(
      page.getByRole('button', { name: copy.transporters.add })
    ).toBeVisible()
  })

  test('chooses a listed transporter and moves on to the documents page', async ({
    page
  }) => {
    await openTransporters(page)

    await page
      .getByRole('radio', { name: values.commercialTransporter.name })
      .check()
    await saveAndContinue(page).click()

    await expectDocumentsOpen(page)
  })

  test('opens the transporter type question with its two options', async ({
    page
  }) => {
    await openTransporterType(page)

    await expectCaptionAboveHeading(page, {
      captionText: captionCopy.sections.newTransporter,
      headingName: copy.transporterAdd.title
    })
    await expect(
      page.getByRole('radio', {
        name: copy.transporterAdd.options.Commercial.text
      })
    ).toBeVisible()
    await expect(
      page.getByRole('radio', {
        name: copy.transporterAdd.options.Private.text
      })
    ).toBeVisible()
  })

  test('adds a commercial transporter and lists it with the added banner', async ({
    page
  }) => {
    await addTransporterOfType(
      page,
      copy.transporterAdd.options.Commercial.text,
      { title: copy.commercialTransporterDetails.title },
      fillCommercialTransporter
    )

    await expect(
      page.getByRole('radio', {
        name: validCommercialTransporter.nameOrOrganisationName,
        exact: false
      })
    ).toBeVisible()
    await expectAddedBannerNaming(
      page,
      validCommercialTransporter.nameOrOrganisationName
    )
  })

  test('adds a private transporter and lists it with the added banner', async ({
    page
  }) => {
    await addTransporterOfType(
      page,
      copy.transporterAdd.options.Private.text,
      { title: copy.privateTransporterDetails.title },
      fillPrivateTransporter
    )

    await expect(
      page.getByRole('radio', {
        name: validPrivateTransporter.nameOrOrganisationName,
        exact: false
      })
    ).toBeVisible()
    await expectAddedBannerNaming(
      page,
      validPrivateTransporter.nameOrOrganisationName
    )
  })

  test('lists Private first with no hint and Commercial second with the Northern Ireland hint, neither chosen, followed by Continue alone', async ({
    page
  }) => {
    await openTransporterType(page)

    const options = transporterTypeOptions(page)
    await expect(options).toHaveCount(2)
    await expect(options.nth(0)).toHaveValue(PRIVATE)
    await expect(options.nth(1)).toHaveValue(COMMERCIAL)
    await expect(options.nth(0)).not.toBeChecked()
    await expect(options.nth(1)).not.toBeChecked()
    await expect(
      page.getByRole('radio', {
        name: copy.transporterAdd.options.Private.text,
        exact: true
      })
    ).toHaveAccessibleDescription('')
    await expect(
      page.getByRole('radio', {
        name: copy.transporterAdd.options.Commercial.text,
        exact: true
      })
    ).toHaveAccessibleDescription(copy.transporterAdd.options.Commercial.hint)

    const form = journeyFormOf(page)
    await expect(form.getByRole('button')).toHaveText([
      copy.transporterAdd.continueButton
    ])
    expect(
      (await continueTransporterType(page).boundingBox()).y
    ).toBeGreaterThan((await options.nth(1).boundingBox()).y)
  })

  test('heads the type question "Choose a transporter type" and warns the trader to check the list for duplicates', async ({
    page
  }) => {
    await openTransporterType(page)

    const heading = page.getByRole('heading', {
      level: 1,
      name: copy.transporterAdd.title,
      exact: true
    })
    const warning = page.getByText(copy.transporterAdd.warning)
    await expect(heading).toBeVisible()
    await expect(warning).toBeVisible()
    expect((await warning.boundingBox()).y).toBeGreaterThan(
      (await heading.boundingBox()).y
    )
  })

  test('continuing with nothing chosen stays on the type question with the message in the summary and inline above the radios, and the summary link focuses the first option', async ({
    page
  }) => {
    await openTransporterType(page)
    await continueTransporterType(page).click()

    await expect(
      page.getByRole('heading', { level: 1, name: copy.transporterAdd.title })
    ).toBeVisible()
    await expectRefusedWithTypeRequired(page)
  })

  test('submitting a type the page does not offer stays on the type question with the message in the summary and inline above the radios, and the summary link focuses the first option', async ({
    page
  }) => {
    await openTransporterType(page)
    await page
      .getByRole('radio', { name: copy.transporterAdd.options.Commercial.text })
      .evaluate((radio) => {
        radio.value = 'Municipal'
        radio.checked = true
      })
    await continueTransporterType(page).click()

    await expect(
      page.getByRole('heading', { level: 1, name: copy.transporterAdd.title })
    ).toBeVisible()
    await expectRefusedWithTypeRequired(page)
  })

  test('the type question goes back to the transporter list opened from the notification view, whose own Back link is unchanged', async ({
    page
  }) => {
    await openTransporters(page)
    const listUrl = new URL(page.url())
    listUrl.search = `?from=${CYA_SLUG}`
    await page.goto(listUrl.toString())
    await expectTransportersOpen(page)
    const listBackHref = await backLink(page).getAttribute('href')
    await page.getByRole('button', { name: copy.transporters.add }).click()

    await backLink(page).click()

    await expectTransportersOpen(page)
    await expect(page).toHaveURL(new RegExp(`\\?from=${CYA_SLUG}$`))
    await expect(backLink(page)).toHaveAttribute('href', listBackHref)
  })
})

test.describe('germinal transporter list rows', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('lists the transporters the service ships in headed columns, each row showing its name, address, approval number, type and status', async ({
    page
  }) => {
    await openTransporters(page)

    for (const heading of Object.values(copy.transporters.table)) {
      await expect(
        page.getByRole('columnheader', { name: heading, exact: true })
      ).toHaveCount(1)
    }

    for (const record of transporterRecords) {
      const row = transporterRow(page, record.name)
      await expect(row).toHaveCount(1)
      await expect(row.getByRole('radio')).toBeVisible()
      await expect(row.getByRole('cell').nth(1)).toHaveText(record.name)
      await expect(row.getByRole('cell').nth(2)).toHaveText(
        addressSummary(record.address)
      )
      await expect(row.getByRole('cell').nth(3)).toHaveText(
        record.approvalNumber ?? sharedCopy.notApplicable
      )
      await expect(row.getByRole('cell').nth(4)).toHaveText(
        copy.transporters.types[record.type]
      )
      await expect(row.getByRole('cell').nth(5)).toHaveText(
        copy.transporters.statuses[record.status]
      )
    }
  })

  test('every row ends with a View details link naming its own transporter', async ({
    page
  }) => {
    await openTransporters(page)

    for (const record of transporterRecords) {
      await expect(
        transporterRow(page, record.name)
          .getByRole('cell')
          .last()
          .getByRole('link', {
            name: `${copy.transporters.viewDetails} ${record.name}`,
            exact: true
          })
      ).toBeVisible()
    }
  })

  test('tags an approved transporter with the green tag and a newly added one with the magenta tag', async ({
    page
  }) => {
    await openTransporters(page)

    const approvedTag = transporterRow(page, approvedRecord.name).getByText(
      copy.transporters.statuses[APPROVED],
      { exact: true }
    )
    const newTag = transporterRow(page, newRecord.name).getByText(
      copy.transporters.statuses[NEW],
      { exact: true }
    )
    await expect(approvedTag).toHaveClass('govuk-tag govuk-tag--green')
    await expect(newTag).toHaveClass('govuk-tag govuk-tag--magenta')
  })

  test('narrows the list to the transporters of a type when its word is typed', async ({
    page
  }) => {
    await openTransporters(page)

    await searchBoxOf(page).fill(copy.transporters.types[PRIVATE])

    await expectOnlyRecordListed(page, privateRecord, commercialRecord)
  })

  test('narrows the list to the transporters of a status when its word is typed', async ({
    page
  }) => {
    await openTransporters(page)

    await searchBoxOf(page).fill(copy.transporters.statuses[NEW])

    await expectOnlyRecordListed(page, newRecord, approvedRecord)
  })

  test('says so and hides the table when the typed term matches nothing', async ({
    page
  }) => {
    await openTransporters(page)

    await searchBoxOf(page).fill(NO_MATCH_TERM)

    await expect(noMatchesMessageOf(page)).toBeVisible()
    await expect(page.getByRole('table')).toBeHidden()
  })
})

test.describe('searching the germinal transporter list without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('searching by name leaves only the matching transporter on the list', async ({
    page
  }) => {
    await openTransporters(page)
    await searchTransporters(page, privateRecord.name)

    await expectOnlyRecordListed(page, privateRecord, commercialRecord)
  })

  test('searching by address finds the transporter at it', async ({ page }) => {
    await openTransporters(page)
    await searchTransporters(page, privateRecord.address.postcode)

    await expectOnlyRecordListed(page, privateRecord, commercialRecord)
  })

  test('searching by approval number finds the transporter it belongs to', async ({
    page
  }) => {
    await openTransporters(page)
    await searchTransporters(page, commercialRecord.approvalNumber)

    await expectOnlyRecordListed(page, commercialRecord, privateRecord)
  })

  test('searching by type leaves only the transporters of that type on the list', async ({
    page
  }) => {
    await openTransporters(page)
    await searchTransporters(page, copy.transporters.types[COMMERCIAL])

    await expectOnlyRecordListed(page, commercialRecord, privateRecord)
  })

  test('searching by status leaves only the transporters of that status on the list', async ({
    page
  }) => {
    await openTransporters(page)
    await searchTransporters(page, copy.transporters.statuses[NEW])

    await expectOnlyRecordListed(page, newRecord, approvedRecord)
  })

  test('says so when nothing matches, rather than showing an empty table or an error', async ({
    page
  }) => {
    await openTransporters(page)
    await searchTransporters(page, NO_MATCH_TERM)

    await expect(noMatchesMessageOf(page)).toBeVisible()
    await expect(page.getByRole('table')).toBeHidden()
    await expect(errorSummary(page)).toHaveCount(0)
  })
})

test.describe('Save and return to overview on the germinal transporter list', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
  })

  test('with nothing chosen stays on the list with the message in the summary and inline, leaves every transporter unchosen and saves nothing', async ({
    page
  }) => {
    await openTransporters(page)
    const listUrl = page.url()
    const message = copy.transporters.errors.transporterRequired

    await saveAndReturnToHub(page).click()

    await expectTransportersOpen(page)
    await expect(errorSummary(page).getByRole('link')).toHaveText([message])
    await expect(
      page.getByRole('group', { name: copy.transporters.resultsHeading })
    ).toHaveAccessibleDescription(`Error: ${message}`)
    await expect(chosenTransporters(page)).toHaveCount(0)

    await page.goto(listUrl)
    await expectTransportersOpen(page)
    await expect(transporterRow(page, approvedRecord.name)).toHaveCount(1)
    await expect(chosenTransporters(page)).toHaveCount(0)
  })
})
