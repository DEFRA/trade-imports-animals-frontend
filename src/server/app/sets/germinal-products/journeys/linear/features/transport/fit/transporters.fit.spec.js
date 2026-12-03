import { expect, test } from '@playwright/test'
import {
  AIR,
  answerArrivalDetailsBy,
  expectArrivalDetailsOpen,
  expectCaptionAboveHeading,
  expectDocumentsOpen,
  expectTransportersOpen,
  openIdentification,
  passIdentification,
  saveAndContinue,
  signIn,
  values
} from '../../../../../../../../../../fit/germinal-products-journey.js'
import { continueTransporterType } from '../../../../../../../../../../fit/germinal-products-journey.js'
import {
  fillCommercialTransporter,
  fillPrivateTransporter,
  validCommercialTransporter,
  validPrivateTransporter
} from '../../../../../../../../../../fit/transporter-forms.js'
import { copy as captionCopy } from '../../../flow/section-captions/copy/copy.en.js'
import { copy } from '../copy/copy.en.js'

const openTransporters = async (page) => {
  await openIdentification(page)
  await passIdentification(page)
  await expectArrivalDetailsOpen(page)
  await answerArrivalDetailsBy(page, AIR)
  await expectTransportersOpen(page)
}

const openTransporterType = async (page) => {
  await openTransporters(page)
  await page.getByRole('button', { name: copy.transporters.add }).click()
  await expect(
    page.getByRole('heading', { name: copy.transporterAdd.title })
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
    await expect(
      page.getByText(copy.transporters.addedBanner.title)
    ).toBeVisible()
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
    await expect(
      page.getByText(copy.transporters.addedBanner.title)
    ).toBeVisible()
  })
})
