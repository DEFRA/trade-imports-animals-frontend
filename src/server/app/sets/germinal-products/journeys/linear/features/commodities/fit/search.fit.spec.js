import { expect, test } from '@playwright/test'
import {
  answerOrigin,
  backLink,
  cancelAndReturnToHub,
  errorSummary,
  expectCaptionAboveHeading,
  expectNoSeriousOrCriticalViolations,
  expectThreeSaveControls,
  germinalCattleOption,
  saveAndContinue,
  saveAndReturnToHub,
  signIn,
  startNotificationFromList,
  withoutJavaScript
} from '../../../../../../../../../../fit/germinal-products-journey.js'
import {
  commoditySearchBox,
  searchCommodities
} from '../../../../../../../../../../fit/commodity-search.js'
import { countriesOrigin } from '../../../../../../../services/_capture/fixtures.js'
import { copy as sharedCopy } from '../../../../../../../shared/copy.en.js'
import { copy as captionCopy } from '../../../flow/section-captions/copy/copy.en.js'
import { copy as importReasonCopy } from '../../import-reason/copy/copy.en.js'
import { copy as originCopy } from '../../origin/copy/copy.en.js'
import { copy } from '../copy/copy.en.js'
import { BOS_TAURUS_ROW, GERMINAL_CATTLE_CODE } from '../test-support.js'

const france = countriesOrigin.find(({ code }) => code === 'FR')

const GERMINAL_GROUP_CODES = ['05111000', '05119985']

const expectGerminalGroupsOnly = async (page) => {
  await expect(
    page.locator('#commodity-search-results').getByRole('group')
  ).toHaveCount(GERMINAL_GROUP_CODES.length)
  for (const code of GERMINAL_GROUP_CODES) {
    await expect(
      page
        .getByRole('group', { name: code, exact: true })
        .getByRole('checkbox', {
          name: 'Bos taurus (Domestic Cattle)',
          exact: true
        })
    ).toBeVisible()
  }
}

test.describe('germinal commodity search', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page)
    await startNotificationFromList(page)
    await answerOrigin(page, france.name)
  })

  test('shows the title, caption, inset, search box, save controls and Cancel link', async ({
    page
  }) => {
    await expectCaptionAboveHeading(page, {
      captionText: captionCopy.sections.aboutTheConsignment,
      headingName: copy.search.title
    })
    await expect(page).toHaveTitle(
      `${copy.search.title} - ${sharedCopy.layout.serviceName} - GOV.UK`
    )
    await expect(page.getByText(copy.search.inset)).toBeVisible()
    await expect(
      commoditySearchBox(page, copy.search.searchLabel)
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: copy.search.searchButton, exact: true })
    ).toBeVisible()
    await expectThreeSaveControls(page)
    await expect(cancelAndReturnToHub(page)).toBeVisible()
  })

  test('hints that semen, ova or embryos can be searched for', async ({
    page
  }) => {
    await expect(
      commoditySearchBox(page, copy.search.searchLabel)
    ).toHaveAccessibleDescription(copy.search.searchHint)
  })

  test('opens Help with commodity codes to explain the code and link to the Trade Tariff tool in a new tab, with (opens in a new tab) on its own line', async ({
    page
  }) => {
    const help = page.locator('details').filter({
      hasText: copy.search.help.summary
    })
    await help.getByText(copy.search.help.summary).click()

    await expect(help.getByText(copy.search.help.reference)).toBeVisible()
    await expect(help.getByText(copy.search.help.describes)).toBeVisible()
    const tariffLink = help.getByRole('link', {
      name: copy.search.help.lookupLink
    })
    await expect(tariffLink).toHaveAttribute(
      'href',
      copy.search.help.lookupHref
    )
    await expect(tariffLink).toHaveAttribute('target', '_blank')
    await expect(tariffLink).toHaveJSProperty(
      'innerText',
      `${copy.search.help.lookupLink}\n${copy.search.help.lookupNewTab}`
    )
  })

  test('goes Back to the origin page', async ({ page }) => {
    await backLink(page).click()

    await expect(
      page.getByRole('heading', { level: 1, name: originCopy.title })
    ).toBeVisible()
  })

  test('refuses Save and continue with nothing selected and says Select a commodity in the summary and by the search box', async ({
    page
  }) => {
    await saveAndContinue(page).click()

    await expect(
      errorSummary(page).getByRole('link', {
        name: copy.search.errors.selectCommodity
      })
    ).toBeVisible()
    await expect(
      commoditySearchBox(page, copy.search.searchLabel)
    ).toHaveAccessibleDescription(
      `${copy.search.searchHint} Error: ${copy.search.errors.selectCommodity}`
    )
  })

  test('refuses Save and return to overview with nothing selected, keeps the search typed and says Select a commodity in the summary and by the search box', async ({
    page
  }) => {
    const searchBox = commoditySearchBox(page, copy.search.searchLabel)
    await searchBox.fill(BOS_TAURUS_ROW.speciesLatinName)
    await saveAndReturnToHub(page).click()

    await expect(
      page.getByRole('heading', { level: 1, name: copy.search.title })
    ).toBeVisible()
    await expect(
      errorSummary(page).getByRole('link', {
        name: copy.search.errors.selectCommodity
      })
    ).toBeVisible()
    await expect(searchBox).toHaveAccessibleDescription(
      `${copy.search.searchHint} Error: ${copy.search.errors.selectCommodity}`
    )
    await expect(searchBox).toHaveValue(BOS_TAURUS_ROW.speciesLatinName)
  })

  test('says No results found when Search is pressed for a word no germinal commodity matches', async ({
    page
  }) => {
    await searchCommodities(page, copy.search.searchLabel, 'zebra')

    await expect(
      page
        .locator('#commodity-search-results')
        .getByText(copy.search.noResults, { exact: true })
    ).toBeVisible()
  })

  test('reports 1 selected with a Remove control for the chosen species under its commodity code, and Clear all leaves nothing chosen', async ({
    page
  }) => {
    await searchCommodities(page, copy.search.searchLabel, 'cattle')
    await germinalCattleOption(page).check()

    const selection = page.locator('#commodity-selection')
    await expect(
      selection.getByRole('heading', {
        name: copy.search.selected.heading(1)
      })
    ).toBeVisible()
    await expect(
      selection.locator('.app-multi-select-search__selected-group-label')
    ).toHaveText([`${GERMINAL_CATTLE_CODE}:`])
    await expect(
      selection.locator('.app-multi-select-search__chip-label')
    ).toHaveText([BOS_TAURUS_ROW.speciesLatinName])
    await expect(
      selection.getByRole('button', {
        name: copy.search.selected.remove(
          BOS_TAURUS_ROW.speciesLatinName,
          GERMINAL_CATTLE_CODE
        ),
        exact: true
      })
    ).toBeVisible()

    await selection
      .getByRole('button', { name: copy.search.selected.clearAll })
      .click()

    await expect(germinalCattleOption(page)).not.toBeChecked()
    await saveAndContinue(page).click()
    await expect(
      errorSummary(page).getByRole('link', {
        name: copy.search.errors.selectCommodity
      })
    ).toBeVisible()
  })

  test('lists the germinal commodities for cattle as the search is typed, without pressing Search', async ({
    page
  }) => {
    await commoditySearchBox(page, copy.search.searchLabel).fill('cattle')

    await expectGerminalGroupsOnly(page)
  })

  test('lists the germinal commodities for cattle and no live-animal commodity when Search is pressed', async ({
    page
  }) => {
    await searchCommodities(page, copy.search.searchLabel, 'cattle')

    await expectGerminalGroupsOnly(page)
  })

  test('lists the germinal commodities for cattle when Search is pressed with JavaScript off', async ({
    page,
    browser
  }) => {
    await withoutJavaScript(page, browser, async (plainPage) => {
      await searchCommodities(plainPage, copy.search.searchLabel, 'cattle')

      await expectGerminalGroupsOnly(plainPage)
    })
  })

  test('opens Main import reason after a germinal commodity is chosen and saved', async ({
    page
  }) => {
    await searchCommodities(page, copy.search.searchLabel, 'cattle')
    await germinalCattleOption(page).check()
    await saveAndContinue(page).click()

    await expect(
      page.getByRole('heading', { level: 1, name: importReasonCopy.title })
    ).toBeVisible()
  })

  test('has no serious or critical axe violations on first load, with results and with its error', async ({
    page
  }) => {
    await expectNoSeriousOrCriticalViolations(page, 'Germinal commodities')
    await searchCommodities(page, copy.search.searchLabel, 'cattle')
    await expectNoSeriousOrCriticalViolations(
      page,
      'Germinal commodities with results'
    )
    await saveAndContinue(page).click()
    await expect(errorSummary(page)).toBeVisible()
    await expectNoSeriousOrCriticalViolations(
      page,
      'Germinal commodities with its error'
    )
  })
})
