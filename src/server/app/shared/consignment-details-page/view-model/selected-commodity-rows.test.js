import { describe, expect, it } from 'vitest'

import {
  buildChangeableCommoditiesTable,
  buildRemovableCommoditiesTable,
  commoditySummaryLabelOf
} from './selected-commodity-rows.js'
import {
  ESCAPED_LABEL,
  HTML_LABEL,
  RIGHT,
  SPECIES_LABEL,
  leadingCells,
  selectedTableHeadings
} from '../test-support.js'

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

describe('#commoditySummaryLabelOf', () => {
  const lineOf = (commodityCode, speciesLatinName, speciesCommonName) => ({
    entry: { commodityCode, speciesLatinName, speciesCommonName }
  })

  const named = {
    commodityNameFor: (code) => (code === '0102' ? 'Cattle' : undefined),
    listsSpeciesIndividually: (code) => code === '01061900'
  }

  it('Should name a group by the name the set holds for its code, with the Latin names in brackets', () => {
    expect(
      commoditySummaryLabelOf(named, [
        lineOf('0102', 'Bos taurus'),
        lineOf('0102', 'Bison bison')
      ])
    ).toBe('Cattle (Bos taurus, Bison bison)')
  })

  it('Should name a group by its code when the set holds no name for it', () => {
    expect(
      commoditySummaryLabelOf(named, [
        lineOf('05111000', 'Bos taurus'),
        lineOf('05111000', 'Bison bison'),
        lineOf('05119985', 'Felis catus')
      ])
    ).toBe('05111000 (Bos taurus, Bison bison), 05119985 (Felis catus)')
  })

  it('Should name each line of a code listed species by species by its common name', () => {
    expect(
      commoditySummaryLabelOf(named, [
        lineOf('01061900', 'Felis catus', 'Domestic Cat'),
        lineOf('01061900', 'Canis lupus familiaris', 'Domestic Dog')
      ])
    ).toBe('Domestic Cat (Felis catus), Domestic Dog (Canis lupus familiaris)')
  })
})
