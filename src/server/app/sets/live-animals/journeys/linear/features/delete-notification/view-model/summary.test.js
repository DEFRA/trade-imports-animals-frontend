import { describe, expect, it } from 'vitest'

import { evaluateAnswers } from '../../../../../../../bridge/evaluation.js'
import {
  BISON_BISON_ROW,
  BOS_TAURUS_ROW,
  EQUUS_CABALUS_ROW,
  FELIS_CATUS_ROW,
  MUSTELA_PUTORIUS_FURO_ROW,
  OSTRICHES_CODE,
  STRUTHIO_ROW,
  lineOf
} from '../../commodities/search/test-support.js'
import { deleteSummaryRows } from './summary.js'

const JOURNEY = { journeyId: 'GBN-AG-26-ABCDEF' }

const commodityLineEntries = (...rowAndCounts) =>
  rowAndCounts.map(([row, numberOfAnimalsQuantity]) =>
    lineOf(row, { numberOfAnimalsQuantity })
  )

const rowsFor = async (answers) =>
  deleteSummaryRows(JOURNEY, answers, evaluateAnswers(answers))

describe('#deleteSummaryRows', () => {
  it('Should give the four rows in order, labelled by the delete page copy, for a notification carrying lines, counts and an origin', async () => {
    const rows = await rowsFor({
      countryOfOrigin: 'FR',
      commodityLines: commodityLineEntries([BOS_TAURUS_ROW, '3'])
    })

    expect(rows.map((row) => row.key.text)).toEqual([
      'Reference number',
      'Commodity',
      'Number',
      'Origin'
    ])
    expect(rows[0].value.text).toBe(JOURNEY.journeyId)
    expect(rows[1].value.text).toBe('Cattle (Bos taurus)')
    expect(rows[2].value.text).toBe('3')
    expect(rows[3].value.text).toBe('France')
  })

  it('Should give the number of a line of 9223372036854775807 animals exactly, grouped in thousands', async () => {
    const rows = await rowsFor({
      countryOfOrigin: 'FR',
      commodityLines: commodityLineEntries([
        BOS_TAURUS_ROW,
        '9223372036854775807'
      ])
    })

    expect(rows[2].value.text).toBe('9,223,372,036,854,775,807')
  })

  it('Should name a commodity reference data names by that name, and join several commodities by commas', async () => {
    const rows = await rowsFor({
      countryOfOrigin: 'FR',
      commodityLines: commodityLineEntries(
        [EQUUS_CABALUS_ROW, '1'],
        [BOS_TAURUS_ROW, '2']
      )
    })

    expect(rows[1].value.text).toBe(
      'Horse (Equus cabalus), Cattle (Bos taurus)'
    )
  })

  it('Should name a commodity reference data does not name by its code', async () => {
    const rows = await rowsFor({
      countryOfOrigin: 'FR',
      commodityLines: commodityLineEntries([STRUTHIO_ROW, '1'])
    })

    expect(rows[1].value.text).toBe(`${OSTRICHES_CODE} (Struthio spp.)`)
  })

  it('Should give the commodity the set lists per species one entry per line, named by that line species common name', async () => {
    const rows = await rowsFor({
      countryOfOrigin: 'FR',
      commodityLines: commodityLineEntries(
        [MUSTELA_PUTORIUS_FURO_ROW, '1'],
        [FELIS_CATUS_ROW, '2']
      )
    })

    expect(rows[1].value.text).toBe(
      'Ferret (Mustela putorius furo), Domestic Cat (Felis catus)'
    )
  })

  it('Should sum the Number row across more than one line', async () => {
    const rows = await rowsFor({
      countryOfOrigin: 'FR',
      commodityLines: commodityLineEntries(
        [BOS_TAURUS_ROW, '3'],
        [BISON_BISON_ROW, '4']
      )
    })

    expect(rows[2].value.text).toBe('7')
  })

  it('Should name a commodity by name alone when its line carries no species Latin name', async () => {
    const rows = await rowsFor({
      countryOfOrigin: 'FR',
      commodityLines: [{ commodityCode: '0102', animalIdentifiers: [{}] }]
    })

    expect(rows[1].value.text).toBe('Cattle')
  })

  it('Should show "Not applicable" in the Origin row with no country of origin, and in the Number row with no line carrying a count', async () => {
    const rows = await rowsFor({
      commodityLines: commodityLineEntries([BOS_TAURUS_ROW, ''])
    })

    expect(rows[2].value.text).toBe('Not applicable')
    expect(rows[3].value.text).toBe('Not applicable')
  })

  it('Should show the country label reference data gives for the stored country of origin', async () => {
    const rows = await rowsFor({
      countryOfOrigin: 'DE',
      commodityLines: commodityLineEntries([BOS_TAURUS_ROW, '1'])
    })

    expect(rows[3].value.text).toBe('Germany')
  })
})
