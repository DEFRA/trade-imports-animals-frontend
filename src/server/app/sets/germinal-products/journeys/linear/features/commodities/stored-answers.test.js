import { SET_ID } from '../../../../set.js'
import { useGerminalProductsSet } from '../../../../test-support.js'
import { beforeAll, describe, expect, it } from 'vitest'

import { buildDispatch } from '../../../../../../flow/dispatch.js'
import { taskRowOfId } from '../../../../../../flow/journey-flow.js'
import {
  entryStoredErrors,
  invalidRowIds,
  rowStoredErrors
} from '../../../../../../flow/stored-answers.js'
import { withSetContext } from '../../../../../../shared/set-context.js'
import { dispatchPages } from '../index.js'
import { copy } from './copy/copy.en.js'
import { BOS_TAURUS_ROW } from './test-support.js'

const quantityMessage = copy.consignmentDetails.errors.quantityWholeNumber

describe('germinal products stored answers', () => {
  useGerminalProductsSet()
  beforeAll(() => {
    buildDispatch(SET_ID, dispatchPages)
  })

  const inGerminalSet = (check) => withSetContext(SET_ID, check)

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
      const errors = await entryStoredErrors(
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
