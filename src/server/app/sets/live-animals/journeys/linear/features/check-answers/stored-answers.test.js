import { SET_ID } from '../../../../set.js'
import { beforeAll, describe, expect, it } from 'vitest'

import { buildDispatch } from '../../../../../../flow/dispatch.js'
import { taskRowOfId } from '../../../../../../flow/journey-flow.js'
import {
  cardStoredErrors,
  invalidRowIds,
  rowStoredErrors
} from '../../../../../../flow/stored-answers.js'
import { dispatchPages } from '../index.js'
import { copy as transportCopy } from '../transport/copy/copy.en.js'
import { REVIEW_CARDS } from './view-model/incomplete-cards.js'

const PORT_ABSENT_FROM_LIST = 'GB ZZZ'
const KNOWN_PORT = 'GB ABD'
const portMessage = transportCopy.portOfEntry.errors.portNoLongerAvailable

beforeAll(() => {
  buildDispatch(SET_ID, dispatchPages)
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
