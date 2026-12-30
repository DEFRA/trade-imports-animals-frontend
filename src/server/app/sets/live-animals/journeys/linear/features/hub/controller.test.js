import { SET_BASE, SET_ID } from '../../../../set.js'
import { describe, expect, it } from 'vitest'

import {
  driveHandler,
  useStubbedJourney
} from '../../../../../../engine/test-support.js'
import { dispatchPages } from '../index.js'
import {
  completeNotification,
  cattleLine,
  chickenFlockLine,
  seedFromFranceWithCommodityLineOfAnimals,
  seedFromFranceWithOneEarTaggedCattle,
  withOriginSaved
} from '../../../../test-support.js'
import {
  BOS_TAURUS_ROW,
  GALLUS_GALLUS_ROW,
  lineOf
} from '../commodities/search/test-support.js'
import { TEMPLATES } from '../../config.js'
import { notificationViewPage } from '../check-answers/page.js'
import { arrivalWindow } from '../transport/port-of-entry/arrival-window.js'
import { formatDateText } from '../../../../../../lib/validate/calendar.js'
import { readDateAnswer } from '../../../../../../shared/kit.js'
import { routes } from './controller.js'
import { copy } from './copy/copy.en.js'

const getHandler = routes.find((route) => route.method === 'GET').handler

const COMPLETE = copy.statuses.complete
const TO_DO = copy.statuses.toDo

const rowsOf = (groups) => groups.flatMap((group) => group.items)
const rowByTitle = (groups, title) =>
  rowsOf(groups).find((item) => item.title.text === title)

describe('#handler — stored-answer validity demotes the identification tag', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should read Identification details To do for a stored animal record carrying no identifier, and Complete for one carrying an ear tag', async () => {
    const identificationStatusOf = async (seed) => {
      const result = await driveHandler(getHandler, { seed })
      return rowByTitle(
        result.view.context.groups,
        copy.rows.animalIdentification.title
      ).status.tag.text
    }

    expect(
      await identificationStatusOf(seedFromFranceWithOneEarTaggedCattle())
    ).toBe(COMPLETE)
    expect(
      await identificationStatusOf(
        withOriginSaved({
          commodityLines: [
            lineOf(BOS_TAURUS_ROW, {
              numberOfAnimalsQuantity: '1',
              animalIdentifiers: [{ animalIdentifierEarTag: '' }]
            })
          ]
        })
      )
    ).toBe(TO_DO)
  })

  it('Should read Identification details To do for a record holding only a classification, and only a hatching date', async () => {
    const identificationStatusOf = async (unit) => {
      const result = await driveHandler(getHandler, {
        seed: withOriginSaved({
          commodityLines: [
            lineOf(GALLUS_GALLUS_ROW, {
              numberOfAnimalsQuantity: '1',
              animalIdentifiers: [unit]
            })
          ]
        })
      })
      return rowByTitle(
        result.view.context.groups,
        copy.rows.animalIdentification.title
      ).status.tag.text
    }

    expect(
      await identificationStatusOf({
        animalIdentifierClassification: 'LAYING_PULLETS'
      })
    ).toBe(TO_DO)
    expect(
      await identificationStatusOf({
        animalIdentifierHatchingDate: { day: '27', month: '3', year: '2026' }
      })
    ).toBe(TO_DO)
  })
})

describe('#handler — Identification details asks a record per animal, or one per species for a commodity identified once per species', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  const identificationStatusOf = async (...commodityLines) => {
    const result = await driveHandler(getHandler, {
      seed: withOriginSaved({ commodityLines })
    })
    return rowByTitle(
      result.view.context.groups,
      copy.rows.animalIdentification.title
    ).status.tag.text
  }

  it.each([
    [TO_DO, 'a cattle line of 3 holds 1 identified record', 3, 1],
    [COMPLETE, 'a cattle line of 3 holds 3 identified records', 3, 3]
  ])('Should read %s when %s', async (status, _case, animals, earTags) => {
    expect(await identificationStatusOf(cattleLine({ animals, earTags }))).toBe(
      status
    )
  })

  it.each([
    [COMPLETE, 'holds one flock record', 1],
    [TO_DO, 'holds no record', 0]
  ])(
    'Should read %s when a chicken line of 500 %s',
    async (status, _case, flockIds) => {
      expect(
        await identificationStatusOf(
          chickenFlockLine({ animals: 500, flockIds })
        )
      ).toBe(status)
    }
  )
})

describe('#handler — the packages total sums the answered package counts, and reads 0 when none is answered', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should read both totals as 0 when the notification holds no commodity line', async () => {
    const result = await driveHandler(getHandler, {})

    expect(result.view.context.commodityTotals).toEqual({
      animals: 0,
      packages: 0
    })
  })

  it('Should sum the packages total when at least one line holds a number of packages', async () => {
    const result = await driveHandler(getHandler, {
      seed: withOriginSaved({
        commodityLines: [
          lineOf(BOS_TAURUS_ROW, {
            numberOfAnimalsQuantity: '3',
            numberOfPackages: '2'
          })
        ]
      })
    })

    expect(result.view.context.commodityTotals).toEqual({
      animals: '3',
      packages: '2'
    })
  })

  it('Should show the animals total of a line of 9223372036854775807 animals exactly, grouped in thousands', async () => {
    const result = await driveHandler(getHandler, {
      seed: withOriginSaved({
        commodityLines: [
          lineOf(BOS_TAURUS_ROW, {
            numberOfAnimalsQuantity: '9223372036854775807'
          })
        ]
      })
    })

    expect(result.view.context.commodityTotals.animals).toBe(
      '9,223,372,036,854,775,807'
    )
  })

  it('Should read the packages total as 0, and the animals total as a figure, when the line holds no number of packages', async () => {
    const result = await driveHandler(getHandler, {
      seed: seedFromFranceWithCommodityLineOfAnimals(4)
    })

    expect(result.view.context.commodityTotals).toEqual({
      animals: '4',
      packages: 0
    })
  })
})

describe('#handler — Overview lists the journey in its page order', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should list the five group captions, and under them the task titles, in the order Save and continue visits them', async () => {
    const result = await driveHandler(getHandler, {
      seed: completeNotification()
    })

    expect(
      result.view.context.groups.map((group) => [
        group.caption,
        group.items.map((item) => item.title.text)
      ])
    ).toEqual([
      [
        copy.groups['about-the-consignment'],
        [
          copy.rows.origin.title,
          copy.rows.commodities.title,
          copy.rows.importReason.title
        ]
      ],
      [
        copy.groups['description-of-the-goods'],
        [
          copy.rows.consignmentDetails.title,
          copy.rows.animalIdentification.title,
          copy.rows.additionalDetails.title
        ]
      ],
      [
        copy.groups['transport-and-arrival'],
        [
          copy.rows.arrivalDetails.title,
          copy.rows.transitCountries.title,
          copy.rows.transporter.title
        ]
      ],
      [copy.groups.documents, [copy.rows.documents.title]],
      [copy.groups['consignment-parties'], [copy.rows.addresses.title]]
    ])
  })
})

describe('#handler — Commodity details demotes a stored count or number of packages of 0 and leaves blank optional numbers unflagged', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  const commodityDetailsStatusOf = async (line) => {
    const result = await driveHandler(getHandler, {
      seed: withOriginSaved({ commodityLines: [lineOf(BOS_TAURUS_ROW, line)] })
    })
    return rowByTitle(
      result.view.context.groups,
      copy.rows.consignmentDetails.title
    ).status.tag.text
  }

  it('Should not flag a blank number of packages, while a line with no count is still To do', async () => {
    expect(
      await commodityDetailsStatusOf({ numberOfAnimalsQuantity: '3' })
    ).toBe(COMPLETE)
    expect(await commodityDetailsStatusOf({})).toBe(TO_DO)
  })

  it('Should read To do for a stored count of 0 beside a valid number of packages', async () => {
    expect(
      await commodityDetailsStatusOf({
        numberOfAnimalsQuantity: '0',
        numberOfPackages: '2'
      })
    ).toBe(TO_DO)
  })

  it('Should read To do for a stored number of packages of 0 beside a count', async () => {
    expect(
      await commodityDetailsStatusOf({
        numberOfAnimalsQuantity: '3',
        numberOfPackages: '0'
      })
    ).toBe(TO_DO)
  })
})

const STALE_PORT = 'GB ZZZ'
const KNOWN_PORT = 'GB ABD'
const arrivalDetailsAnswers = {
  portOfEntry: STALE_PORT,
  arrivalDateAtPort: readDateAnswer(
    { arrivalDateAtPort: formatDateText(arrivalWindow().max) },
    'arrivalDateAtPort'
  ),
  meansOfTransport: 'ROAD_VEHICLE',
  transportIdentification: 'FR-892-LK',
  transportDocumentReference: 'CMR-2026-884721'
}

describe('#handler — row status, links and view', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should read To do for a row whose stored answer no longer passes its own page rules, even though every field is present', async () => {
    const result = await driveHandler(getHandler, {
      seed: arrivalDetailsAnswers
    })

    expect(
      rowByTitle(result.view.context.groups, copy.rows.arrivalDetails.title)
        .status.tag.text
    ).toBe(TO_DO)
  })

  it('Should read Complete for the same row once its stored port is one the reader still offers', async () => {
    const result = await driveHandler(getHandler, {
      seed: { ...arrivalDetailsAnswers, portOfEntry: KNOWN_PORT }
    })

    expect(
      rowByTitle(result.view.context.groups, copy.rows.arrivalDetails.title)
        .status.tag.text
    ).toBe(COMPLETE)
  })

  it('Should link every task row to its page with exactly the Overview mark added', async () => {
    const result = await driveHandler(getHandler, {
      seed: completeNotification()
    })
    const items = rowsOf(result.view.context.groups)

    expect(items.length).toBeGreaterThan(0)
    for (const item of items) {
      const [pagePathOfRow] = item.href.split('?')
      expect(item.href).toBe(`${pagePathOfRow}?from=overview`)
    }
  })

  it('Should link the review with the Overview mark and the dashboard to the set root', async () => {
    const result = await driveHandler(getHandler, {
      seed: completeNotification()
    })
    const { reviewHref, dashboardHref } = result.view.context

    expect(reviewHref).toMatch(
      new RegExp(`/${notificationViewPage.slug}\\?from=overview$`)
    )
    expect(dashboardHref).toBe(SET_BASE)
  })

  it('Should render the overview template with the overview copy and commodity totals', async () => {
    const result = await driveHandler(getHandler, {})

    expect(result.view.view).toBe(`${TEMPLATES}/features/hub/template`)
    expect(result.view.context.heading).toBe(copy.title)
    expect(result.view.context.commodityTotals).toEqual({
      animals: 0,
      packages: 0
    })
  })
})
