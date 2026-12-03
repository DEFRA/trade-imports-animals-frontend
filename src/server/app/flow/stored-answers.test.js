import { SET_ID as LIVE_SET_ID } from '../sets/live-animals/set.js'
import { SET_ID as GERMINAL_SET_ID } from '../sets/germinal-products/set.js'
import { beforeAll, describe, expect, it } from 'vitest'

import { dispatchPages as liveDispatchPages } from '../sets/live-animals/journeys/linear/features/index.js'
import { dispatchPages as germinalDispatchPages } from '../sets/germinal-products/journeys/linear/features/index.js'
import { useGerminalProductsSet } from '../sets/germinal-products/test-support.js'
import { BOS_TAURUS_ROW } from '../sets/germinal-products/journeys/linear/features/commodities/test-support.js'
import { copy as germinalConsignmentCopy } from '../sets/germinal-products/journeys/linear/features/commodities/copy/copy.en.js'
import { REVIEW_CARDS } from '../sets/live-animals/journeys/linear/features/check-answers/view-model/incomplete-cards.js'
import { copy as transportCopy } from '../sets/live-animals/journeys/linear/features/transport/copy/copy.en.js'
import { withSetContext } from '../shared/set-context.js'
import { buildDispatch } from './dispatch.js'
import { taskRowOfId } from './journey-flow.js'
import {
  cardStoredErrors,
  invalidRowIds,
  rowStoredErrors
} from './stored-answers.js'

const PORT_ABSENT_FROM_LIST = 'GB ZZZ'
const KNOWN_PORT = 'GB ABD'
const portMessage = transportCopy.portOfEntry.errors.portNoLongerAvailable
const quantityMessage =
  germinalConsignmentCopy.consignmentDetails.errors.quantityWholeNumber

beforeAll(() => {
  buildDispatch(LIVE_SET_ID, liveDispatchPages)
})

describe('live animals stored answers', () => {
  describe('#rowStoredErrors', () => {
    it('Should return nothing for a row whose pages carry no validation', async () => {
      const errors = await rowStoredErrors(taskRowOfId('origin'), {}, {})
      expect(errors).toEqual({})
    })

    it('Should return the page own field message when a stored answer no longer passes its rules', async () => {
      const errors = await rowStoredErrors(
        taskRowOfId('arrivalDetails'),
        { portOfEntry: PORT_ABSENT_FROM_LIST },
        {}
      )
      expect(errors).toEqual({ portOfEntry: portMessage })
    })

    it('Should return nothing when the stored answer still passes', async () => {
      const errors = await rowStoredErrors(
        taskRowOfId('arrivalDetails'),
        { portOfEntry: KNOWN_PORT },
        {}
      )
      expect(errors).toEqual({})
    })
  })

  describe('#invalidRowIds', () => {
    it('Should hold only the row whose stored answer no longer passes its rules', async () => {
      const invalid = await invalidRowIds(
        { portOfEntry: PORT_ABSENT_FROM_LIST },
        {}
      )
      expect(invalid.has('arrivalDetails')).toBe(true)
      expect(invalid.has('origin')).toBe(false)
    })

    it('Should be empty for answers that pass every rule the rows carry', async () => {
      const invalid = await invalidRowIds({ portOfEntry: KNOWN_PORT }, {})
      expect(invalid.size).toBe(0)
    })
  })

  describe('#cardStoredErrors', () => {
    const cardWhoseSecondRowIsInvalid = {
      id: 'test',
      rows: ['origin', 'arrivalDetails']
    }

    it('Should take the first message a card rows produced', async () => {
      const errors = await cardStoredErrors(
        [cardWhoseSecondRowIsInvalid],
        { portOfEntry: PORT_ABSENT_FROM_LIST },
        {}
      )
      expect(errors).toEqual({ test: portMessage })
    })

    it('Should carry no entry for a card whose rows all pass', async () => {
      const errors = await cardStoredErrors(
        [cardWhoseSecondRowIsInvalid],
        { portOfEntry: KNOWN_PORT },
        {}
      )
      expect(errors).toEqual({})
    })

    it('Should carry no stored card error for a line with no animals count', async () => {
      expect(
        await cardStoredErrors(
          REVIEW_CARDS,
          {
            commodityLines: [
              { commodityCode: '0102', speciesLatinName: 'Bos taurus' }
            ]
          },
          {}
        )
      ).toEqual({})
    })
  })
})

describe('germinal products stored answers', () => {
  useGerminalProductsSet()
  beforeAll(() => {
    buildDispatch(GERMINAL_SET_ID, germinalDispatchPages)
  })

  const inGerminalSet = (check) => withSetContext(GERMINAL_SET_ID, check)

  const answersWithStoredQuantityOfZero = {
    commodityLines: [{ ...BOS_TAURUS_ROW, quantity: '0' }]
  }
  const commodityDetailsCard = {
    id: 'commodityDetails',
    rows: ['consignmentDetails']
  }

  it('Should return the quantity message for the germinal Commodity details row', () =>
    inGerminalSet(async () => {
      const errors = await rowStoredErrors(
        taskRowOfId('consignmentDetails'),
        answersWithStoredQuantityOfZero,
        {}
      )
      expect(errors).toEqual({ 'quantity-0': quantityMessage })
    }))

  it('Should hold the germinal row whose stored quantity no longer passes, and no other', () =>
    inGerminalSet(async () => {
      const invalid = await invalidRowIds(answersWithStoredQuantityOfZero, {})
      expect([...invalid]).toEqual(['consignmentDetails'])
    }))

  it('Should name the card of the germinal row whose stored quantity no longer passes', () =>
    inGerminalSet(async () => {
      const errors = await cardStoredErrors(
        [commodityDetailsCard],
        answersWithStoredQuantityOfZero,
        {}
      )
      expect(errors).toEqual({ commodityDetails: quantityMessage })
    }))

  it('Should hold no germinal row for a stored line with no quantity', () =>
    inGerminalSet(async () => {
      const invalid = await invalidRowIds(
        { commodityLines: [BOS_TAURUS_ROW] },
        {}
      )
      expect(invalid.size).toBe(0)
    }))
})
