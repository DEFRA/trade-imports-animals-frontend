import { SET_ID } from '../../../set.js'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { dispatchPages } from '../features/index.js'
import { buildDispatch } from '../../../../../flow/dispatch.js'
import { copy as transportCopy } from '../features/transport/copy/copy.en.js'
import { pagePath } from '../../../../../shared/paths.js'
import { withTrail } from '../../../../../shared/trail.js'
import { animalIdentificationPage } from '../features/commodities/page.js'
import {
  REVIEW_ENTRIES,
  reviewErrorHref
} from '../features/check-answers/view-model/incomplete-cards.js'
import { applyStoredIdentifierRule } from '../../../test-support.js'
import { taskRowById } from './task-rows.js'
import {
  cardStoredErrors,
  invalidRowIds,
  rowStoredErrors
} from './stored-answers.js'

const PORT_NOT_IN_FIXTURE = 'GB ZZZ'
const KNOWN_PORT = 'GB ABD'
const portMessage = transportCopy.portOfEntry.errors.portNoLongerAvailable

beforeAll(() => {
  buildDispatch(SET_ID, dispatchPages)
})

describe('#rowStoredErrors', () => {
  it('Should return nothing for a row whose pages carry no validation', async () => {
    const errors = await rowStoredErrors(taskRowById('origin'), {}, {})
    expect(errors).toEqual({})
  })

  it('Should return the page own field message when a stored answer no longer passes its rules', async () => {
    const errors = await rowStoredErrors(
      taskRowById('arrivalDetails'),
      { portOfEntry: PORT_NOT_IN_FIXTURE },
      {}
    )
    expect(errors).toEqual({ portOfEntry: portMessage })
  })

  it('Should return nothing when the stored answer still passes', async () => {
    const errors = await rowStoredErrors(
      taskRowById('arrivalDetails'),
      { portOfEntry: KNOWN_PORT },
      {}
    )
    expect(errors).toEqual({})
  })
})

describe('#invalidRowIds', () => {
  it('Should hold only the row whose stored answer no longer passes its rules', async () => {
    const invalid = await invalidRowIds(
      { portOfEntry: PORT_NOT_IN_FIXTURE },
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
  const cardShapedEntry = { id: 'test', rows: ['origin', 'arrivalDetails'] }

  it('Should take the first message a card rows produced', async () => {
    const errors = await cardStoredErrors(
      [cardShapedEntry],
      { portOfEntry: PORT_NOT_IN_FIXTURE },
      {}
    )
    expect(errors).toEqual({ test: portMessage })
  })

  it('Should carry no entry for a card whose rows all pass', async () => {
    const errors = await cardStoredErrors(
      [cardShapedEntry],
      { portOfEntry: KNOWN_PORT },
      {}
    )
    expect(errors).toEqual({})
  })
})

describe('#cardStoredErrors over the review entries', () => {
  const identifierMessage = 'The ear tag no longer passes its rules'
  let restoreDispatch

  beforeAll(() => {
    restoreDispatch = applyStoredIdentifierRule(identifierMessage)
  })

  afterAll(() => {
    restoreDispatch()
  })

  it('Should key a stored identifier error to the identification entry alone', async () => {
    const errors = await cardStoredErrors(REVIEW_ENTRIES, {}, {})

    expect(errors).toEqual({ animalIdentification: identifierMessage })
  })

  it('Should link a stored identifier error to the identification page', () => {
    const changeContext = {
      journeyId: 'journey-1',
      changeLinkTrail: ['check-your-answers']
    }

    expect(
      reviewErrorHref('animalIdentification', {
        pageAnchors: new Set(),
        changeContext
      })
    ).toBe(
      withTrail(
        pagePath('journey-1', animalIdentificationPage.slug),
        changeContext.changeLinkTrail
      )
    )
  })
})
