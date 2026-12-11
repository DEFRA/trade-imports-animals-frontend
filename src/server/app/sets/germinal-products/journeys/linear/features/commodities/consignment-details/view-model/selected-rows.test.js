import { describe, expect, it } from 'vitest'

import { speciesLabel } from '../../species-label.js'
import {
  BISON_BISON_ROW,
  BOS_TAURUS_ROW,
  EQUUS_CABALLUS_ROW,
  commodityLinesFixture
} from '../../test-support.js'
import { buildSelectedRows } from './selected-rows.js'

describe('#buildSelectedRows', () => {
  it('Should give a code one row naming the commodity code, listing the label of every species under it', () => {
    expect(
      buildSelectedRows(
        commodityLinesFixture(
          [BOS_TAURUS_ROW],
          [BISON_BISON_ROW],
          [EQUUS_CABALLUS_ROW]
        )
      )
    ).toEqual([
      {
        code: '05111000',
        labels: [speciesLabel(BOS_TAURUS_ROW), speciesLabel(BISON_BISON_ROW)],
        removeAction: 'remove:05111000'
      },
      {
        code: '05119985',
        labels: [speciesLabel(EQUUS_CABALLUS_ROW)],
        removeAction: 'remove:05119985'
      }
    ])
  })
})
