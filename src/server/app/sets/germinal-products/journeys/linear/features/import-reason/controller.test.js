import {
  withGerminalOriginSaved,
  useGerminalProductsSet
} from '../../../../test-support.js'
import { SET_ID } from '../../../../set.js'
import { describe, expect, it } from 'vitest'

import {
  driveHandler,
  expectOneRefusalLogged,
  getHandlerOf,
  postHandlerOf,
  useStubbedJourney
} from '../../../../../../engine/test-support.js'
import { pagePath } from '../../../../../../shared/paths.js'
import { withTrail } from '../../../../../../shared/kit.js'
import { dispatchPages } from '../index.js'

import * as importReason from './controller.js'
import { copy } from './copy/copy.en.js'

const post = postHandlerOf(importReason)
const get = getHandlerOf(importReason)

const OFFERED_PURPOSES = [
  'transfer-of-ownership-sale-gift',
  'breeding',
  'research',
  'production'
]

const earlierQuestionsAnswered = withGerminalOriginSaved({
  commodityLines: [
    {
      commodityCode: '05111000',
      speciesLatinName: 'Bos taurus',
      speciesCommonName: 'Domestic Cattle'
    }
  ]
})

const afterSavingOpensCommodityDetails = (journeyId) =>
  withTrail(pagePath(journeyId, 'consignment-details'), ['import-reason'])

useGerminalProductsSet()
useStubbedJourney(SET_ID, dispatchPages)

describe('GET import-reason — what the page offers', () => {
  it('Should offer Internal market then Transit, each with its hint for consignments', async () => {
    const { view } = await driveHandler(get)

    expect(
      view.context.reasonOptions.map(({ value, hint }) => [value, hint.text])
    ).toEqual([
      ['internalMarket', copy.reasonHints.internalMarket],
      ['transit', copy.reasonHints.transit]
    ])
  })

  it('Should offer the four purposes in order, each with its hint', async () => {
    const { view } = await driveHandler(get)

    expect(
      view.context.purposeOptions.map(({ value, hint }) => [value, hint.text])
    ).toEqual(
      OFFERED_PURPOSES.map((purpose) => [purpose, copy.purpose.hints[purpose]])
    )
  })
})

describe('POST import-reason — a valid answer', () => {
  it('Should commit Internal market with its purpose alone and go on to the Commodity details page', async () => {
    const result = await driveHandler(post, {
      seed: earlierQuestionsAnswered,
      payload: {
        reasonForImport: 'internalMarket',
        purposeInInternalMarket: 'breeding'
      }
    })

    expect(result.after).toEqual({
      ...result.before,
      reasonForImport: 'internalMarket',
      purposeInInternalMarket: 'breeding'
    })
    expect(result.response.redirect).toBe(
      afterSavingOpensCommodityDetails(result.journeyId)
    )
  })

  it('Should commit Transit with its port of exit and destination country alone and go on to the Commodity details page', async () => {
    const result = await driveHandler(post, {
      seed: earlierQuestionsAnswered,
      payload: {
        reasonForImport: 'transit',
        transitPortOfExit: 'GB DVR',
        transitDestinationCountry: 'IE'
      }
    })

    expect(result.after).toEqual({
      ...result.before,
      reasonForImport: 'transit',
      portOfExit: 'GB DVR',
      destinationCountry: 'IE'
    })
    expect(result.response.redirect).toBe(
      afterSavingOpensCommodityDetails(result.journeyId)
    )
  })

  it('Should drop the port of exit and destination country when the reason changes from Transit to Internal market', async () => {
    const result = await driveHandler(post, {
      seed: {
        ...earlierQuestionsAnswered,
        reasonForImport: 'transit',
        portOfExit: 'GB DVR',
        destinationCountry: 'IE'
      },
      payload: {
        reasonForImport: 'internalMarket',
        purposeInInternalMarket: 'research'
      }
    })

    expect(result.after.purposeInInternalMarket).toBe('research')
    expect(result.after.portOfExit).toBeUndefined()
    expect(result.after.destinationCountry).toBeUndefined()
  })

  it('Should accept a submit that names no reason at all, save no reason and log nothing', async () => {
    const result = await driveHandler(post, {
      seed: earlierQuestionsAnswered,
      payload: { reasonForImport: '' }
    })

    expect(result.response.redirect).toBe(
      afterSavingOpensCommodityDetails(result.journeyId)
    )
    expect(result.after.reasonForImport).toBe('')
    expect(result.logger.entries).toEqual([])
  })
})

describe('POST import-reason — the trader leaves a question unanswered', () => {
  const unanswered = [
    {
      name: 'Internal market with no purpose',
      payload: { reasonForImport: 'internalMarket' },
      errors: { purposeInInternalMarket: copy.errors.purposeRequired }
    },
    {
      name: 'Transit with no port of exit and no destination country',
      payload: { reasonForImport: 'transit' },
      errors: {
        transitPortOfExit: copy.errors.portRequired,
        transitDestinationCountry: copy.errors.countryRequired
      }
    }
  ]

  it.each(unanswered)(
    'Should refuse $name, commit nothing and log nothing',
    async ({ payload, errors }) => {
      const result = await driveHandler(post, { payload })

      expect(result.response.statusCode).toBe(400)
      expect(result.view.context.errors).toEqual(errors)
      expect(result.after).toEqual(result.before)
      expect(result.logger.entries).toEqual([])
    }
  )

  it('Should list the port of exit error before the destination country error in the summary', async () => {
    const { view } = await driveHandler(post, {
      payload: { reasonForImport: 'transit' }
    })

    expect(view.context.errorSummary.errorList.map(({ text }) => text)).toEqual(
      [copy.errors.portRequired, copy.errors.countryRequired]
    )
  })
})

describe('POST import-reason — a choice the page does not offer', () => {
  const revealedChoicesNotOffered = [
    {
      name: 'a purpose outside the four',
      payload: {
        reasonForImport: 'internalMarket',
        purposeInInternalMarket: 'slaughter'
      },
      errorCodes: ['purposeInInternalMarket'],
      refusedChoices: { purposeInInternalMarket: 'slaughter' },
      errors: { purposeInInternalMarket: copy.errors.purposeRequired }
    },
    {
      name: 'a port of exit the select does not offer',
      payload: {
        reasonForImport: 'transit',
        transitPortOfExit: 'ZZ NOPE',
        transitDestinationCountry: 'IE'
      },
      errorCodes: ['transitPortOfExit'],
      refusedChoices: { transitPortOfExit: 'ZZ NOPE' },
      errors: { transitPortOfExit: copy.errors.portRequired }
    },
    {
      name: 'a destination country the select does not offer',
      payload: {
        reasonForImport: 'transit',
        transitPortOfExit: 'GB DVR',
        transitDestinationCountry: 'XX'
      },
      errorCodes: ['transitDestinationCountry'],
      refusedChoices: { transitDestinationCountry: 'XX' },
      errors: { transitDestinationCountry: copy.errors.countryRequired }
    }
  ]

  const tampered = [
    {
      name: 'the Re-entry reason',
      payload: { reasonForImport: 'reEntry' },
      errorCodes: ['reasonForImport'],
      refusedChoices: { reasonForImport: 'reEntry' }
    },
    {
      name: 'the Temporary admission horses reason',
      payload: {
        reasonForImport: 'temporaryAdmissionHorses',
        temporaryAdmissionExitDate: '20/12/2026',
        temporaryAdmissionPortOfExit: 'GB DVR'
      },
      errorCodes: ['reasonForImport'],
      refusedChoices: { reasonForImport: 'temporaryAdmissionHorses' }
    },
    ...revealedChoicesNotOffered
  ]

  it.each(tampered)(
    'Should refuse $name with a 400 and commit nothing',
    async ({ payload }) => {
      const result = await driveHandler(post, { payload })

      expect(result.response.statusCode).toBe(400)
      expect(result.after).toEqual(result.before)
    }
  )

  it.each(revealedChoicesNotOffered)(
    'Should refuse $name with a 400, show the message for its field and commit nothing',
    async ({ payload, errors }) => {
      const result = await driveHandler(post, { payload })

      expect(result.response.statusCode).toBe(400)
      expect(result.view.context.errors).toEqual(errors)
      expect(result.after).toEqual(result.before)
    }
  )

  it.each(tampered)(
    'Should log the refusal of $name once with the journey id and the refused value',
    async ({ payload, errorCodes, refusedChoices }) => {
      const result = await driveHandler(post, { payload })

      expectOneRefusalLogged(result.logger, {
        journeyId: result.journeyId,
        errorCodes,
        reason: 'choice-not-offered',
        refusedChoices
      })
    }
  )

  it('Should show no reason chosen when the page is opened after a refused Re-entry', async () => {
    const refused = await driveHandler(post, {
      payload: { reasonForImport: 'reEntry' }
    })
    const reopened = await driveHandler(get, { seed: refused.after })

    expect(
      reopened.view.context.reasonOptions.map(({ checked }) => checked)
    ).toEqual([false, false])
  })
})
