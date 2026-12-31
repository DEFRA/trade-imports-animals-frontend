import { describe, expect, it } from 'vitest'

import {
  buildChangeableCommoditiesTable,
  buildRemovableCommoditiesTable,
  commoditySummaryLabel
} from './selected-commodity-rows.js'
import {
  ESCAPED_LABEL,
  HTML_LABEL,
  RIGHT,
  SPECIES_LABEL,
  leadingCells,
  selectedTableHeadings
} from '../consignment-details/test-support.js'
import { GERMINAL_CATTLE_CODE, GERMINAL_OTHER_CODE } from '../test-support.js'

describe('#buildRemovableCommoditiesTable', () => {
  const removableHtmlTable = () =>
    buildRemovableCommoditiesTable(
      [
        {
          code: GERMINAL_OTHER_CODE,
          labels: [HTML_LABEL],
          removeAction: `remove:${GERMINAL_OTHER_CODE}`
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
      `<button type="submit" class="govuk-link app-link-button" name="action" value="remove:${GERMINAL_OTHER_CODE}">Remove<span class="govuk-visually-hidden"> ${GERMINAL_OTHER_CODE} ${ESCAPED_LABEL}</span></button>`
    )
  })

  it('Should end each row with a Remove button named for its code and species', () => {
    const table = buildRemovableCommoditiesTable(
      [
        {
          code: GERMINAL_CATTLE_CODE,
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
          html: `<button type="submit" class="govuk-link app-link-button" name="action" value="remove:0">Remove<span class="govuk-visually-hidden"> ${GERMINAL_CATTLE_CODE} ${SPECIES_LABEL}</span></button>`,
          classes: RIGHT
        }
      ]
    ])
  })
})

describe('#buildChangeableCommoditiesTable', () => {
  const QUANTITY_HEADING = 'Quantity (unit/pieces)'

  it('Should escape a species label that contains HTML characters in the Change link hidden text', () => {
    const table = buildChangeableCommoditiesTable(
      [{ code: GERMINAL_OTHER_CODE, labels: [HTML_LABEL], count: '1' }],
      selectedTableHeadings,
      QUANTITY_HEADING,
      { change: 'Change' },
      '/notifications/journey-1/commodities'
    )

    expect(table.rows[0][3].html).toBe(
      `<a class="govuk-link" href="/notifications/journey-1/commodities">Change<span class="govuk-visually-hidden"> ${GERMINAL_OTHER_CODE} ${ESCAPED_LABEL}</span></a>`
    )
  })

  it('Should head the count column with the heading given and follow each row with its count and a Change link named for its code and species', () => {
    const table = buildChangeableCommoditiesTable(
      [{ code: GERMINAL_CATTLE_CODE, labels: [SPECIES_LABEL], count: '5' }],
      selectedTableHeadings,
      QUANTITY_HEADING,
      { change: 'Change' },
      '/notifications/journey-1/commodities'
    )

    expect(table.head.slice(-2)).toEqual([
      { text: QUANTITY_HEADING },
      { html: '<span class="govuk-visually-hidden">Actions</span>' }
    ])
    expect(table.rows).toEqual([
      [
        ...leadingCells,
        { text: '5' },
        {
          html: `<a class="govuk-link" href="/notifications/journey-1/commodities">Change<span class="govuk-visually-hidden"> ${GERMINAL_CATTLE_CODE} ${SPECIES_LABEL}</span></a>`,
          classes: RIGHT
        }
      ]
    ])
  })
})

describe('#commoditySummaryLabel', () => {
  const lineOf = (entry) => ({ entry })

  it('Should name each germinal commodity by its code, with the Latin names in brackets', () => {
    expect(
      commoditySummaryLabel([
        lineOf({ commodityCode: '05111000', speciesLatinName: 'Bos taurus' }),
        lineOf({ commodityCode: '05111000', speciesLatinName: 'Bison bison' }),
        lineOf({ commodityCode: '05119985', speciesLatinName: 'Felis catus' })
      ])
    ).toBe('05111000 (Bos taurus, Bison bison), 05119985 (Felis catus)')
  })
})
