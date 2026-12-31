import { describe, expect, it } from 'vitest'

import {
  BISON_BISON_ROW,
  BOS_TAURUS_ROW,
  EQUUS_CABALLUS_ROW
} from '../../test-support.js'
import { knownRowsByKey, lineRow, resultRows } from './rows.js'

describe('#resultRows', () => {
  it('Should give every species of every group its own row, carrying its group code', () => {
    const speciesOf = (row) => ({
      latinName: row.speciesLatinName,
      commonName: row.speciesCommonName
    })
    expect(
      resultRows({
        groups: [
          {
            code: BOS_TAURUS_ROW.commodityCode,
            species: [speciesOf(BOS_TAURUS_ROW), speciesOf(BISON_BISON_ROW)]
          },
          {
            code: EQUUS_CABALLUS_ROW.commodityCode,
            species: [speciesOf(EQUUS_CABALLUS_ROW)]
          }
        ]
      })
    ).toEqual([BOS_TAURUS_ROW, BISON_BISON_ROW, EQUUS_CABALLUS_ROW])
  })

  it('Should give no rows before a search', () => {
    expect(resultRows(null)).toEqual([])
  })
})

describe('#knownRowsByKey', () => {
  it('Should know the rows earlier searches showed and the lines already saved, by key', () => {
    const known = knownRowsByKey({
      answers: {
        commodityLines: [{ ...BOS_TAURUS_ROW, quantity: '3' }]
      },
      flowOnlyAnswers: { commoditySearchRows: [EQUUS_CABALLUS_ROW] }
    })

    expect([...known.keys()]).toEqual([
      '05119985|Equus caballus',
      '05111000|Bos taurus'
    ])
    expect(known.get('05111000|Bos taurus')).toEqual(BOS_TAURUS_ROW)
  })

  it('Should know nothing on a fresh notification', () => {
    expect(knownRowsByKey({ answers: {} }).size).toBe(0)
  })
})

describe('#lineRow', () => {
  it('Should read a stored line back as the row it was saved from', () => {
    expect(lineRow({ ...EQUUS_CABALLUS_ROW, quantity: '2' })).toEqual(
      EQUUS_CABALLUS_ROW
    )
  })
})
