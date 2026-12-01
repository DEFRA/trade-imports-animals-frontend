import { describe, expect, it } from 'vitest'

import { commoditySummaryLabel } from './selected-commodity-rows.js'
import {
  BOS_TAURUS_ROW,
  EQUUS_CABALUS_ROW,
  FELIS_CATUS_ROW,
  MUSTELA_PUTORIUS_FURO_ROW,
  OSTRICHES_CODE,
  STRUTHIO_ROW
} from '../search/test-support.js'
import { commodityLinesFixture } from '../test-support.js'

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
