import {
  completeGerminalNotification,
  germinalBovineLine,
  identifiedGerminalBovineLine,
  useGerminalProductsSet,
  withGerminalOriginSaved
} from '../../../../test-support.js'
import { SET_BASE, SET_ID } from '../../../../set.js'
import { describe, expect, it } from 'vitest'

import {
  driveHandler,
  useStubbedJourney
} from '../../../../../../engine/test-support.js'
import { dashboardPath } from '../../../../../../shared/paths.js'
import { dispatchPages } from '../index.js'
import { pagePathFrom } from '../../../../../../engine/test-support.js'
import { TEMPLATES } from '../../config.js'
import { notificationViewPage } from '../check-answers/page.js'
import { arrivalWindow } from '../transport/port-of-entry/arrival-window.js'
import { formatDateText } from '../../../../../../lib/validate/calendar.js'
import { readDateAnswer } from '../../../../../../shared/kit.js'
import { routes } from './controller.js'
import { copy } from './copy/copy.en.js'
import { BOS_TAURUS_ROW } from '../commodities/test-support.js'

const getHandler = routes.find((route) => route.method === 'GET').handler

const ORIGIN_ROW_TITLE = copy.rows.origin.title

const COMMODITIES_ROW_TITLE = copy.rows.commodities.title

const IMPORT_REASON_ROW_TITLE = copy.rows.importReason.title

const COMMODITY_DETAILS_ROW_TITLE = copy.rows.consignmentDetails.title

const IDENTIFICATION_ROW_TITLE = copy.rows.identification.title

const ARRIVAL_DETAILS_ROW_TITLE = copy.rows.arrivalDetails.title

const TRANSIT_COUNTRIES_ROW_TITLE = copy.rows.transitCountries.title

const TRANSPORT_DETAILS_ROW_TITLE = copy.rows.transporter.title

const UPLOAD_DOCUMENTS_ROW_TITLE = copy.rows.documents.title

const ADDRESSES_ROW_TITLE = copy.rows.addresses.title

const ABOUT_THE_CONSIGNMENT_SECTION = '1. About the consignment'

const DESCRIPTION_OF_THE_GOODS_SECTION = '2. Description of the goods'

const TRANSPORT_AND_ARRIVAL_SECTION = '3. Transport and arrival'

const DOCUMENTS_SECTION = '4. Documents'

const ADDRESSES_SECTION = '5. Addresses'

const rowsOf = (groups) => groups.flatMap((group) => group.items)

const sectionsOf = (groups) =>
  groups.map((group) => ({
    caption: group.caption,
    tasks: group.items.map((item) => item.title.text)
  }))

const partyAnswer = (name) => ({ name, address: { countryCode: 'FR' } })

const PARTY_ANSWERS = {
  placeOfOrigin: partyAnswer('Origin Farm'),
  consignor: partyAnswer('Sender Ltd'),
  consignee: partyAnswer('Buyer Ltd'),
  importer: partyAnswer('Importer Ltd'),
  placeOfDestination: partyAnswer('Destination Yard')
}

const addressesRowOf = ({ view }) =>
  rowsOf(view.context.groups).find(
    (item) => item.title.text === ADDRESSES_ROW_TITLE
  )

useGerminalProductsSet()
useStubbedJourney(SET_ID, dispatchPages)

describe('germinal overview', () => {
  it('Should list the origin, commodities, import reason, Commodity details, arrival, transport, documents and consignment addresses tasks, in their five numbered sections', async () => {
    const { view } = await driveHandler(getHandler)

    expect(view.context.groups.map((group) => group.caption)).toEqual([
      ABOUT_THE_CONSIGNMENT_SECTION,
      DESCRIPTION_OF_THE_GOODS_SECTION,
      TRANSPORT_AND_ARRIVAL_SECTION,
      DOCUMENTS_SECTION,
      ADDRESSES_SECTION
    ])
    expect(rowsOf(view.context.groups).map((item) => item.title.text)).toEqual([
      ORIGIN_ROW_TITLE,
      COMMODITIES_ROW_TITLE,
      IMPORT_REASON_ROW_TITLE,
      COMMODITY_DETAILS_ROW_TITLE,
      ARRIVAL_DETAILS_ROW_TITLE,
      TRANSPORT_DETAILS_ROW_TITLE,
      UPLOAD_DOCUMENTS_ROW_TITLE,
      ADDRESSES_ROW_TITLE
    ])
  })

  it('Should hint the consignment addresses task with the four parties it covers', async () => {
    const result = await driveHandler(getHandler)

    expect(addressesRowOf(result).hint).toEqual({
      text: 'Consignor or Exporter, Consignee, Importer and Place of Destination'
    })
  })

  it('Should tag the consignment addresses task To do while a party is missing, then Complete once all five are given', async () => {
    const { placeOfDestination: _missing, ...fourParties } = PARTY_ANSWERS
    const fourGiven = await driveHandler(getHandler, { seed: fourParties })
    const fiveGiven = await driveHandler(getHandler, { seed: PARTY_ANSWERS })

    expect(addressesRowOf(fourGiven).status.tag.text).toBe('To do')
    expect(addressesRowOf(fiveGiven).status.tag.text).toBe('Complete')
  })

  it('Should tag the import reason task To do until a reason and its purpose are answered, then Complete', async () => {
    const importReasonRowOf = ({ view }) =>
      rowsOf(view.context.groups).find(
        (item) => item.title.text === IMPORT_REASON_ROW_TITLE
      )
    const empty = await driveHandler(getHandler)
    const answered = await driveHandler(getHandler, {
      seed: {
        reasonForImport: 'internalMarket',
        purposeInInternalMarket: 'breeding'
      }
    })

    expect(importReasonRowOf(empty).status.tag.text).toBe('To do')
    expect(importReasonRowOf(answered).status.tag.text).toBe('Complete')
  })

  it('Should tag the Commodity details task To do until every species has a quantity, then Complete, with What are you importing? Complete throughout', async () => {
    const rowTitled = (title, { view }) =>
      rowsOf(view.context.groups).find((item) => item.title.text === title)
    const cattleLine = {
      commodityCode: '05111000',
      speciesLatinName: 'Bos taurus',
      speciesCommonName: 'Domestic Cattle'
    }
    const waterBuffaloLine = {
      commodityCode: '05111000',
      speciesLatinName: 'Bubalus bubalis',
      speciesCommonName: 'Water Buffalo'
    }
    const withoutQuantity = await driveHandler(getHandler, {
      seed: { commodityLines: [cattleLine, waterBuffaloLine] }
    })
    const withOneQuantity = await driveHandler(getHandler, {
      seed: {
        commodityLines: [{ ...cattleLine, quantity: '40' }, waterBuffaloLine]
      }
    })
    const withEveryQuantity = await driveHandler(getHandler, {
      seed: {
        commodityLines: [
          { ...cattleLine, quantity: '40' },
          { ...waterBuffaloLine, quantity: '7' }
        ]
      }
    })

    expect(
      rowTitled(COMMODITY_DETAILS_ROW_TITLE, withoutQuantity).status.tag.text
    ).toBe('To do')
    expect(
      rowTitled(COMMODITY_DETAILS_ROW_TITLE, withOneQuantity).status.tag.text
    ).toBe('To do')
    expect(
      rowTitled(COMMODITY_DETAILS_ROW_TITLE, withEveryQuantity).status.tag.text
    ).toBe('Complete')
    expect(
      rowTitled(COMMODITIES_ROW_TITLE, withoutQuantity).status.tag.text
    ).toBe('Complete')
  })

  it('Should link the Commodity details task to the Commodity details page carrying the overview trail', async () => {
    const result = await driveHandler(getHandler)
    const row = rowsOf(result.view.context.groups).find(
      (item) => item.title.text === COMMODITY_DETAILS_ROW_TITLE
    )

    expect(row.href).toBe(
      pagePathFrom('overview', result.journeyId, 'consignment-details')
    )
  })

  it('Should list Commodity details then Identification details under 2. Description of the goods once the notification holds a commodity line, every task in its numbered section, linking Identification details to its page', async () => {
    const result = await driveHandler(getHandler, {
      seed: withGerminalOriginSaved({
        reasonForImport: 'internalMarket',
        purposeInInternalMarket: 'breeding',
        commodityLines: [{ ...BOS_TAURUS_ROW, quantity: '40' }]
      })
    })

    const rows = rowsOf(result.view.context.groups)
    expect(rows.map((item) => item.title.text)).toEqual([
      ORIGIN_ROW_TITLE,
      COMMODITIES_ROW_TITLE,
      IMPORT_REASON_ROW_TITLE,
      COMMODITY_DETAILS_ROW_TITLE,
      IDENTIFICATION_ROW_TITLE,
      ARRIVAL_DETAILS_ROW_TITLE,
      TRANSPORT_DETAILS_ROW_TITLE,
      UPLOAD_DOCUMENTS_ROW_TITLE,
      ADDRESSES_ROW_TITLE
    ])
    expect(sectionsOf(result.view.context.groups)).toEqual([
      {
        caption: ABOUT_THE_CONSIGNMENT_SECTION,
        tasks: [
          ORIGIN_ROW_TITLE,
          COMMODITIES_ROW_TITLE,
          IMPORT_REASON_ROW_TITLE
        ]
      },
      {
        caption: DESCRIPTION_OF_THE_GOODS_SECTION,
        tasks: [COMMODITY_DETAILS_ROW_TITLE, IDENTIFICATION_ROW_TITLE]
      },
      {
        caption: TRANSPORT_AND_ARRIVAL_SECTION,
        tasks: [ARRIVAL_DETAILS_ROW_TITLE, TRANSPORT_DETAILS_ROW_TITLE]
      },
      { caption: DOCUMENTS_SECTION, tasks: [UPLOAD_DOCUMENTS_ROW_TITLE] },
      { caption: ADDRESSES_SECTION, tasks: [ADDRESSES_ROW_TITLE] }
    ])
    expect(rows[4].href).toBe(
      pagePathFrom('overview', result.journeyId, 'commodities/identification')
    )
  })

  it('Should list origin, What are you importing? and Main import reason in that order under 1. About the consignment once origin is answered, the last two To do', async () => {
    const { view } = await driveHandler(getHandler, {
      seed: withGerminalOriginSaved({})
    })

    const [aboutTheConsignment] = view.context.groups
    expect(aboutTheConsignment.caption).toBe(ABOUT_THE_CONSIGNMENT_SECTION)
    expect(
      aboutTheConsignment.items.map((item) => [
        item.title.text,
        item.status.tag.text
      ])
    ).toEqual([
      [ORIGIN_ROW_TITLE, 'Complete'],
      [COMMODITIES_ROW_TITLE, 'To do'],
      [IMPORT_REASON_ROW_TITLE, 'To do']
    ])
  })

  it('Should link the origin task to the origin page carrying the overview trail', async () => {
    const { view, journeyId } = await driveHandler(getHandler)

    const [originRow] = rowsOf(view.context.groups)
    expect(originRow.href).toBe(pagePathFrom('overview', journeyId, 'origin'))
  })

  it('Should link the consignment addresses task to the addresses page carrying the overview trail', async () => {
    const result = await driveHandler(getHandler)

    expect(addressesRowOf(result).href).toBe(
      pagePathFrom('overview', result.journeyId, 'addresses')
    )
  })

  it('Should tag the origin task To do until the country and region question are answered, then Complete', async () => {
    const empty = await driveHandler(getHandler)
    const answered = await driveHandler(getHandler, {
      seed: { countryOfOrigin: 'FR', regionOfOriginCodeRequirement: 'no' }
    })

    expect(rowsOf(empty.view.context.groups)[0].status.tag.text).toBe('To do')
    expect(rowsOf(answered.view.context.groups)[0].status.tag.text).toBe(
      'Complete'
    )
  })

  it('Should return to the dashboard and link Review and submit to the review page carrying the overview trail', async () => {
    const { view, journeyId } = await driveHandler(getHandler)

    expect(view.context.dashboardHref).toBe(dashboardPath())
    expect(view.context.reviewHref).toBe(
      pagePathFrom('overview', journeyId, 'notification-view')
    )
    expect(view.context.heading).toBe('Overview')
  })
})

describe('germinal overview Commodity details completeness', () => {
  const commodityDetailsStatusOf = async (seed) => {
    const { view } = await driveHandler(getHandler, { seed })
    return rowsOf(view.context.groups).find(
      (item) => item.title.text === COMMODITY_DETAILS_ROW_TITLE
    ).status.tag.text
  }

  const lineWith = (answers) => ({ ...BOS_TAURUS_ROW, ...answers })

  it('Should tag Commodity details Complete with a quantity on every species and packages, weight and temperature blank', async () => {
    expect(
      await commodityDetailsStatusOf({
        commodityLines: [lineWith({ quantity: '12' })]
      })
    ).toBe('Complete')
  })

  it('Should tag Commodity details Complete with a quantity, packages of 1 or more and a weight above 0', async () => {
    expect(
      await commodityDetailsStatusOf({
        commodityLines: [
          lineWith({
            quantity: '12',
            numberOfPackages: '3',
            totalGrossWeight: '12.5'
          })
        ]
      })
    ).toBe('Complete')
  })

  it.each([
    ['a number of packages of 0', { numberOfPackages: '0' }],
    ['a total gross weight of 0', { totalGrossWeight: '0' }]
  ])('Should tag Commodity details To do with %s', async (_name, invalid) => {
    expect(
      await commodityDetailsStatusOf({
        commodityLines: [lineWith({ quantity: '12', ...invalid })]
      })
    ).toBe('To do')
  })

  it('Should tag Commodity details To do with no species chosen', async () => {
    expect(await commodityDetailsStatusOf({})).toBe('To do')
  })
})

describe('germinal overview commodity totals', () => {
  const totalsOf = async (commodityLines) => {
    const { view } = await driveHandler(getHandler, {
      seed: { commodityLines }
    })
    return view.context.commodityTotals
  }

  it('Should total the quantities and the numbers of packages across the lines', async () => {
    expect(
      await totalsOf([
        { ...BOS_TAURUS_ROW, quantity: '12', numberOfPackages: '3' },
        { ...BOS_TAURUS_ROW, quantity: '8', numberOfPackages: '1' }
      ])
    ).toEqual({ quantity: '20', packages: '4' })
  })

  it('Should read 0 for both totals before any line has a quantity or a number of packages', async () => {
    expect(await totalsOf([])).toEqual({ quantity: '0', packages: '0' })
    expect(await totalsOf([BOS_TAURUS_ROW])).toEqual({
      quantity: '0',
      packages: '0'
    })
  })

  it('Should add nothing for a quantity that is 0 or not a number', async () => {
    expect(
      await totalsOf([
        { ...BOS_TAURUS_ROW, quantity: '0' },
        { ...BOS_TAURUS_ROW, quantity: 'abc' }
      ])
    ).toEqual({ quantity: '0', packages: '0' })
  })
})

describe('germinal overview Transit countries task', () => {
  it.each([
    ['Road', 'ROAD_VEHICLE'],
    ['Rail', 'RAILWAY']
  ])(
    'Should list the Transit countries task between Arrival details and Transport details for %s, reading To do with no country added and Complete once one is',
    async (_name, meansOfTransport) => {
      const none = await driveHandler(getHandler, {
        seed: {
          ...completeGerminalNotification([germinalBovineLine]),
          meansOfTransport
        }
      })
      const one = await driveHandler(getHandler, {
        seed: {
          ...completeGerminalNotification([germinalBovineLine]),
          meansOfTransport,
          transitedCountries: ['FR']
        }
      })

      const titles = rowsOf(none.view.context.groups).map(
        (item) => item.title.text
      )
      expect(titles.slice(5, 8)).toEqual([
        ARRIVAL_DETAILS_ROW_TITLE,
        TRANSIT_COUNTRIES_ROW_TITLE,
        TRANSPORT_DETAILS_ROW_TITLE
      ])
      const transitRowOf = ({ view }) =>
        rowsOf(view.context.groups).find(
          (item) => item.title.text === TRANSIT_COUNTRIES_ROW_TITLE
        )
      expect(transitRowOf(none).status.tag.text).toBe('To do')
      expect(transitRowOf(one).status.tag.text).toBe('Complete')
    }
  )

  it.each([
    ['Air', 'AIRPLANE'],
    ['Sea', 'VESSEL']
  ])(
    'Should leave the Transit countries task off the overview for %s',
    async (_name, meansOfTransport) => {
      const result = await driveHandler(getHandler, {
        seed: {
          ...completeGerminalNotification([germinalBovineLine]),
          meansOfTransport
        }
      })

      expect(
        rowsOf(result.view.context.groups).map((item) => item.title.text)
      ).not.toContain(TRANSIT_COUNTRIES_ROW_TITLE)
      expect(sectionsOf(result.view.context.groups)[2]).toEqual({
        caption: TRANSPORT_AND_ARRIVAL_SECTION,
        tasks: [ARRIVAL_DETAILS_ROW_TITLE, TRANSPORT_DETAILS_ROW_TITLE]
      })
    }
  )
})

describe('germinal overview Identification details completeness', () => {
  const identificationStatusOf = async (commodityLines) => {
    const { view } = await driveHandler(getHandler, {
      seed: completeGerminalNotification(commodityLines)
    })
    return rowsOf(view.context.groups).find(
      (item) => item.title.text === IDENTIFICATION_ROW_TITLE
    ).status.tag.text
  }

  const SECOND_SPECIES = {
    ...germinalBovineLine,
    speciesLatinName: 'Bubalus bubalis'
  }

  it('Should tag Identification details To do when the only species has no identifier', async () => {
    expect(
      await identificationStatusOf([{ ...germinalBovineLine, quantity: '12' }])
    ).toBe('To do')
  })

  it('Should tag Identification details Complete when the only species has just a donor', async () => {
    expect(
      await identificationStatusOf([
        {
          ...germinalBovineLine,
          quantity: '12',
          donorNameOrId: 'Donor 7'
        }
      ])
    ).toBe('Complete')
  })

  it('Should tag Identification details To do when only the first of two species is identified', async () => {
    expect(
      await identificationStatusOf([
        identifiedGerminalBovineLine,
        { ...SECOND_SPECIES, quantity: '4' }
      ])
    ).toBe('To do')
  })

  it('Should tag Identification details Complete when both species are identified', async () => {
    expect(
      await identificationStatusOf([
        identifiedGerminalBovineLine,
        { ...SECOND_SPECIES, quantity: '4', identificationMark: 'M1' }
      ])
    ).toBe('Complete')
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

const arrivalDetailsRowOf = ({ view }) =>
  rowsOf(view.context.groups).find(
    (item) => item.title.text === ARRIVAL_DETAILS_ROW_TITLE
  )

describe('germinal overview row status, links and view', () => {
  it('Should read To do for a row whose stored answer no longer passes its own page rules, even though every field is present', async () => {
    const result = await driveHandler(getHandler, {
      seed: arrivalDetailsAnswers
    })

    expect(arrivalDetailsRowOf(result).status.tag.text).toBe(copy.statuses.toDo)
  })

  it('Should read Complete for the same row once its stored port is one the reader still offers', async () => {
    const result = await driveHandler(getHandler, {
      seed: { ...arrivalDetailsAnswers, portOfEntry: KNOWN_PORT }
    })

    expect(arrivalDetailsRowOf(result).status.tag.text).toBe(
      copy.statuses.complete
    )
  })

  it('Should link every task row to its page with exactly the Overview mark added', async () => {
    const result = await driveHandler(getHandler, {
      seed: completeGerminalNotification([germinalBovineLine])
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
      seed: completeGerminalNotification([germinalBovineLine])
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
      quantity: '0',
      packages: '0'
    })
  })
})
