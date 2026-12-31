import { describe, expect, it } from 'vitest'

import {
  buildChangeableCommoditiesTable,
  buildRemovableCommoditiesTable,
  commoditySummaryLabel
} from './selected-commodity-rows.js'
import {
  BOS_TAURUS_ROW,
  EQUUS_CABALUS_ROW,
  FELIS_CATUS_ROW,
  MUSTELA_PUTORIUS_FURO_ROW,
  OSTRICHES_CODE,
  STRUTHIO_ROW
} from '../search/test-support.js'
import { commodityLinesFixture } from '../test-support.js'
import {
  ESCAPED_LABEL,
  HTML_LABEL,
  RIGHT,
  SPECIES_LABEL,
  leadingCells,
  selectedTableHeadings
} from '../consignment-details/test-support.js'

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
      selectedTableHeadings,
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
      selectedTableHeadings,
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
      [{ code: '01061900', labels: [HTML_LABEL], count: '1' }],
      selectedTableHeadings,
      'Number of animals',
      { change: 'Change' },
      '/notifications/journey-1/commodities'
    )

    expect(table.rows[0][3].html).toBe(
      `<a class="govuk-link" href="/notifications/journey-1/commodities">Change<span class="govuk-visually-hidden"> 01061900 ${ESCAPED_LABEL}</span></a>`
    )
  })

  it('Should head the count column with the heading given and follow each row with its count and a Change link named for its code and species', () => {
    const table = buildChangeableCommoditiesTable(
      [{ code: '0102', labels: [SPECIES_LABEL], count: '5' }],
      selectedTableHeadings,
      'Quantity (unit/pieces)',
      { change: 'Change' },
      '/notifications/journey-1/commodities'
    )

    expect(table.head.slice(-2)).toEqual([
      { text: 'Quantity (unit/pieces)' },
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
  const lineOf = (commodityCode, speciesLatinName, speciesCommonName) => ({
    entry: { commodityCode, speciesLatinName, speciesCommonName }
  })

  it('Should name a commodity reference data names by that name, with its lines species Latin names in brackets', () => {
    expect(
      commoditySummaryLabel(commodityLinesFixture([BOS_TAURUS_ROW, 1]))
    ).toBe('Cattle (Bos taurus)')
  })

  it('Should name a group by the name the set holds for its code, with the Latin names in brackets', () => {
    expect(
      commoditySummaryLabel([
        lineOf('0102', 'Bos taurus'),
        lineOf('0102', 'Bison bison')
      ])
    ).toBe('Cattle (Bos taurus, Bison bison)')
  })

  it('Should name a group by its code when the set holds no name for it', () => {
    expect(
      commoditySummaryLabel([
        lineOf('05111000', 'Bos taurus'),
        lineOf('05111000', 'Bison bison'),
        lineOf('05119985', 'Felis catus')
      ])
    ).toBe('05111000 (Bos taurus, Bison bison), 05119985 (Felis catus)')
  })

  it('Should name each line of a code listed species by species by its common name', () => {
    expect(
      commoditySummaryLabel([
        lineOf('01061900', 'Felis catus', 'Domestic Cat'),
        lineOf('01061900', 'Canis lupus familiaris', 'Domestic Dog')
      ])
    ).toBe('Domestic Cat (Felis catus), Domestic Dog (Canis lupus familiaris)')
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
