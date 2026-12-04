import { describe, expect, it } from 'vitest'

import { DRAFT } from '../../../../../../../../engine/index.js'
import { toRow } from './index.js'

const LATE_EVENING_INSTANT = '2026-09-10T23:35:39.455Z'
const ITS_UTC_DAY = '10 Sep 2026'
const ITS_LONDON_DAY = '11 Sep 2026'

const BST_ARRIVAL_DATE = '2026-07-21'
const BST_ARRIVAL_DAY = '21 Jul 2026'

const draftJourney = (overrides = {}) => ({
  journeyId: 'GBN-AG-26-ABCDEF',
  status: DRAFT,
  ...overrides
})

describe('#toRow date columns', () => {
  it('Should render a BST arrival as the day chosen and a late-evening creation as its UK day', async () => {
    const row = await toRow(
      draftJourney({
        arrivalDate: BST_ARRIVAL_DATE,
        createdAt: LATE_EVENING_INSTANT,
        submittedAt: LATE_EVENING_INSTANT
      })
    )

    expect(row).toMatchObject({
      arrival: BST_ARRIVAL_DAY,
      created: ITS_LONDON_DAY,
      submitted: ITS_LONDON_DAY
    })
  })

  it('Should read arrival off its own UTC components while created and submitted convert into the service zone', async () => {
    const row = await toRow(
      draftJourney({
        arrivalDate: LATE_EVENING_INSTANT,
        createdAt: LATE_EVENING_INSTANT,
        submittedAt: LATE_EVENING_INSTANT
      })
    )

    expect(row).toMatchObject({
      arrival: ITS_UTC_DAY,
      created: ITS_LONDON_DAY,
      submitted: ITS_LONDON_DAY
    })
  })
})
