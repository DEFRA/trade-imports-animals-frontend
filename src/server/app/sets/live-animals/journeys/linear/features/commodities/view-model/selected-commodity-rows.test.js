import { describe, expect, it } from 'vitest'

import {
  buildChangeableCommoditiesTable,
  buildRemovableCommoditiesTable,
  commoditySummaryLabel
} from './selected-commodity-rows.js'
import {
  BOS_TAURUS,
  BOS_TAURUS_ROW,
  EQUUS_CABALUS_ROW,
  FELIS_CATUS_ROW,
  MUSTELA_PUTORIUS_FURO_ROW,
  OSTRICHES_CODE,
  STRUTHIO_ROW,
  labelFor
} from '../search/test-support.js'
import { commodityLinesFixture } from '../test-support.js'

const headings = {
  commodityCode: 'Commodity code',
  species: 'Species',
  numberOfAnimals: 'Number of animals',
  actionsHidden: 'Actions'
}

const SPECIES_LABEL = labelFor(BOS_TAURUS)
const HTML_LABEL = 'Felis <catus> & friends'
const ESCAPED_LABEL = 'Felis &lt;catus&gt; &amp; friends'
const WRAPPING = 'app-table__cell--break-anywhere'
const RIGHT = 'govuk-!-text-align-right'

const leadingCells = [
  { text: '0102', classes: WRAPPING },
  { html: SPECIES_LABEL, classes: WRAPPING }
]

describe('#buildRemovableCommoditiesTable', () => {
  const removableHtmlTable = () =>
    buildRemovableCommoditiesTable(
      [
        {
          code: '01061900',
          labels: [HTML_LABEL],
          removeAction: 'remove-species:0'
        }
      ],
      headings,
      { remove: 'Remove' }
    )

  it('Should escape a species label that contains HTML characters in the species cell', () => {
    expect(removableHtmlTable().rows[0][1].html).toBe(ESCAPED_LABEL)
  })

  it('Should escape a species label that contains HTML characters in the Remove hidden text', () => {
    expect(removableHtmlTable().rows[0][2].html).toBe(
      `<button type="submit" class="govuk-link app-link-button" name="action" value="remove-species:0">Remove<span class="govuk-visually-hidden"> 01061900 ${ESCAPED_LABEL}</span></button>`
    )
  })

  it('Should end each row with a Remove button named for its code and species', () => {
    const table = buildRemovableCommoditiesTable(
      [
        {
          code: '0102',
          labels: [SPECIES_LABEL],
          removeAction: 'remove:0'
        }
      ],
      headings,
      { remove: 'Remove' }
    )

    expect(table.head.slice(-1)).toEqual([
      { html: '<span class="govuk-visually-hidden">Actions</span>' }
    ])
    expect(table.rows).toEqual([
      [
        ...leadingCells,
        {
          html: `<button type="submit" class="govuk-link app-link-button" name="action" value="remove:0">Remove<span class="govuk-visually-hidden"> 0102 ${SPECIES_LABEL}</span></button>`,
          classes: RIGHT
        }
      ]
    ])
  })
})

describe('#buildChangeableCommoditiesTable', () => {
  it('Should escape a species label that contains HTML characters in the Change link hidden text', () => {
    const table = buildChangeableCommoditiesTable(
      [
        {
          code: '01061900',
          labels: [HTML_LABEL],
          animals: '1'
        }
      ],
      headings,
      { change: 'Change' },
      '/notifications/journey-1/commodities'
    )

    expect(table.rows[0][3].html).toBe(
      `<a class="govuk-link" href="/notifications/journey-1/commodities">Change<span class="govuk-visually-hidden"> 01061900 ${ESCAPED_LABEL}</span></a>`
    )
  })

  it('Should follow each row with its animal total and a Change link to the commodity list named for its code and species', () => {
    const table = buildChangeableCommoditiesTable(
      [
        {
          code: '0102',
          labels: [SPECIES_LABEL],
          animals: '5'
        }
      ],
      headings,
      { change: 'Change' },
      '/notifications/journey-1/commodities'
    )

    expect(table.head.slice(-2)).toEqual([
      { text: 'Number of animals' },
      { html: '<span class="govuk-visually-hidden">Actions</span>' }
    ])
    expect(table.rows).toEqual([
      [
        ...leadingCells,
        { text: '5' },
        {
          html: `<a class="govuk-link" href="/notifications/journey-1/commodities">Change<span class="govuk-visually-hidden"> 0102 ${SPECIES_LABEL}</span></a>`,
          classes: RIGHT
        }
      ]
    ])
  })
})

describe('#commoditySummaryLabel', () => {
  it('Should name a commodity reference data names by that name, with its lines species Latin names in brackets', () => {
    expect(
      commoditySummaryLabel(commodityLinesFixture([BOS_TAURUS_ROW, 1]))
    ).toBe('Cattle (Bos taurus)')
  })

  it('Should join several commodities by commas', () => {
    expect(
      commoditySummaryLabel(
        commodityLinesFixture([EQUUS_CABALUS_ROW, 1], [BOS_TAURUS_ROW, 2])
      )
    ).toBe('Horse (Equus cabalus), Cattle (Bos taurus)')
  })

  it('Should name a commodity reference data does not name by its code', () => {
    expect(
      commoditySummaryLabel(commodityLinesFixture([STRUTHIO_ROW, 1]))
    ).toBe(`${OSTRICHES_CODE} (Struthio spp.)`)
  })

  it('Should give the commodity the set lists per species one entry per line, named by that line species common name', () => {
    expect(
      commoditySummaryLabel(
        commodityLinesFixture(
          [MUSTELA_PUTORIUS_FURO_ROW, 1],
          [FELIS_CATUS_ROW, 2]
        )
      )
    ).toBe('Ferret (Mustela putorius furo), Domestic Cat (Felis catus)')
  })

  it('Should name a commodity by name alone when its lines carry no species Latin name', () => {
    expect(
      commoditySummaryLabel(
        commodityLinesFixture([{ commodityCode: '0102' }, 1])
      )
    ).toBe('Cattle')
  })

  it('Should name a per-species line by its Latin name when reference data gives it no species common name', () => {
    const latinOnlyRow = {
      commodityCode: FELIS_CATUS_ROW.commodityCode,
      speciesLatinName: 'Vulpes vulpes'
    }

    const label = commoditySummaryLabel(
      commodityLinesFixture([latinOnlyRow, 1])
    )

    expect(label).toBe('Vulpes vulpes (Vulpes vulpes)')
    expect(label).not.toContain('undefined')
  })
})
