import { describe, expect, it } from 'vitest'

import {
  driveHandler,
  trailQuery,
  expectBackLinkIsPath,
  expectOneRefusalLogged,
  getHandlerOf,
  postHandlerOf,
  useStubbedJourney
} from '../../../../../../engine/test-support.js'
import { FELIS_CATUS_ROW } from '../commodities/search/test-support.js'
import { SET_ID } from '../../../../set.js'
import { dispatchPages } from '../index.js'
import { hubPath, pagePath } from '../../../../../../shared/paths.js'
import { TRAIL_START, withTrail } from '../../../../../../shared/kit.js'
import { itSendsBackToWhereTheTraderCameFrom } from '../../../../../../engine/back-link-test-support.js'
import { commoditiesPage } from '../commodities/page.js'

import * as portOfEntry from '../transport/port-of-entry/port-of-entry.controller.js'
import * as importReason from './controller.js'
import { copy } from './copy/copy.en.js'

const post = postHandlerOf(importReason)
const get = getHandlerOf(importReason)

const UNOFFERED_REASON = 'not-a-real-reason'
const EXIT_DATE_TEXT = '20/12/2026'
const EXIT_DATE_PARTS = { day: '20', month: '12', year: '2026' }

describe('POST import-reason — invalid payload', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should answer 400, log the refusal once and re-render an out-of-list reason, committing nothing', async () => {
    const result = await driveHandler(post, {
      payload: { reasonForImport: UNOFFERED_REASON }
    })
    expect(result.response.statusCode).toBe(400)
    expect(result.view.context.errors.reasonForImport).toBeDefined()
    expect(result.after).toEqual(result.before)
    expectOneRefusalLogged(result.logger, {
      journeyId: result.journeyId,
      errorCodes: ['reasonForImport'],
      reason: 'choice-not-offered',
      refusedChoices: { reasonForImport: UNOFFERED_REASON }
    })
  })

  it('Should answer 400 for a reason that names an Object.prototype member, committing nothing', async () => {
    const result = await driveHandler(post, {
      payload: { reasonForImport: 'constructor' }
    })
    expect(result.response.statusCode).toBe(400)
    expect(result.view.context.errors.reasonForImport).toBeDefined()
    expect(result.after).toEqual(result.before)
  })

  it('Should refuse an unanswered purpose on the internal-market reveal, committing nothing', async () => {
    const result = await driveHandler(post, {
      payload: {
        reasonForImport: 'internalMarket',
        purposeInInternalMarket: ''
      }
    })
    expect(result.response.statusCode).toBe(400)
    expect(result.view.context.errors.purposeInInternalMarket).toBe(
      copy.errors.purposeRequired
    )
    expect(result.after).toEqual(result.before)
  })

  it('Should refuse an out-of-list purpose on the internal-market reveal', async () => {
    const result = await driveHandler(post, {
      payload: {
        reasonForImport: 'internalMarket',
        purposeInInternalMarket: 'not-a-real-purpose'
      }
    })
    expect(result.response.statusCode).toBe(400)
    expect(result.view.context.errors.purposeInInternalMarket).toBe(
      copy.errors.purposeRequired
    )
    expect(result.after).toEqual(result.before)
  })

  it('Should still accept a submit that names no reason at all', async () => {
    const result = await driveHandler(post, {
      payload: { reasonForImport: '' }
    })
    expect(result.response.redirect).toBeDefined()
  })

  it('Should refuse the destination country the transit reveal asks for and keep the port the user did choose', async () => {
    const result = await driveHandler(post, {
      payload: {
        reasonForImport: 'transit',
        transitPortOfExit: 'GB DVR',
        transitDestinationCountry: ''
      }
    })
    expect(result.response.statusCode).toBe(400)
    expect(result.view.context.errors.transitDestinationCountry).toBeDefined()
    expect(result.view.context.values.transitPortOfExit).toBe('GB DVR')
    expect(result.after).toEqual(result.before)
  })

  it('Should refuse the destination country the transhipment reveal asks for', async () => {
    const result = await driveHandler(post, {
      payload: {
        reasonForImport: 'transhipmentOrOnwardTravel',
        transhipmentDestinationCountry: ''
      }
    })
    expect(result.response.statusCode).toBe(400)
    expect(result.view.context.errors.transhipmentDestinationCountry).toBe(
      copy.errors.countryRequired
    )
    expect(result.view.context.errors.transitDestinationCountry).toBeUndefined()
    expect(result.after).toEqual(result.before)
  })

  it('Should refuse an unanswered exit date on the temporary-admission reveal, committing nothing', async () => {
    const result = await driveHandler(post, {
      payload: {
        reasonForImport: 'temporaryAdmissionHorses',
        temporaryAdmissionExitDate: '',
        temporaryAdmissionPortOfExit: 'GB DVR'
      }
    })
    expect(result.response.statusCode).toBe(400)
    expect(result.view.context.errors.temporaryAdmissionExitDate).toBe(
      copy.errors.dateRequired
    )
    expect(result.after).toEqual(result.before)
  })

  it('Should ask for both the exit date and the port of exit when neither is answered', async () => {
    const result = await driveHandler(post, {
      payload: { reasonForImport: 'temporaryAdmissionHorses' }
    })
    expect(result.response.statusCode).toBe(400)
    expect(result.view.context.errors.temporaryAdmissionExitDate).toBe(
      copy.errors.dateRequired
    )
    expect(result.view.context.errors.temporaryAdmissionPortOfExit).toBe(
      copy.errors.portRequired
    )
    expect(result.after).toEqual(result.before)
  })

  it('Should not ask for the exit date under a reason that never reveals it', async () => {
    const result = await driveHandler(post, {
      payload: {
        reasonForImport: 'transhipmentOrOnwardTravel',
        transhipmentDestinationCountry: 'FR'
      }
    })
    expect(result.response.redirect).toBeDefined()
  })

  it('Should refuse an unreal exit date the temporary-admission reveal asks for', async () => {
    const result = await driveHandler(post, {
      payload: {
        reasonForImport: 'temporaryAdmissionHorses',
        temporaryAdmissionExitDate: '31/2/2026',
        temporaryAdmissionPortOfExit: 'GB DVR'
      }
    })
    expect(result.response.statusCode).toBe(400)
    expect(result.view.context.errors.temporaryAdmissionExitDate).toBe(
      copy.errors.dateInvalid
    )
    expect(result.view.context.errors.temporaryAdmissionExitDate).not.toBe(
      copy.errors.dateRequired
    )
    expect(result.after).toEqual(result.before)
  })

  it('Should refuse a half-typed exit date and offer the raw text back', async () => {
    const result = await driveHandler(post, {
      payload: {
        reasonForImport: 'temporaryAdmissionHorses',
        temporaryAdmissionExitDate: '27/',
        temporaryAdmissionPortOfExit: 'GB DVR'
      }
    })
    expect(result.response.statusCode).toBe(400)
    expect(result.view.context.errors.temporaryAdmissionExitDate).toBeDefined()
    expect(result.view.context.exitDateField.value).toBe('27/')
    expect(result.after).toEqual(result.before)
  })

  it('Should refuse an unanswered port of exit on the transit reveal', async () => {
    const result = await driveHandler(post, {
      payload: {
        reasonForImport: 'transit',
        transitPortOfExit: '',
        transitDestinationCountry: 'IE'
      }
    })
    expect(result.response.statusCode).toBe(400)
    expect(result.view.context.errors.transitPortOfExit).toBe(
      copy.errors.portRequired
    )
    expect(result.after).toEqual(result.before)
  })

  it('Should refuse an unanswered port of exit on the temporary-admission reveal', async () => {
    const result = await driveHandler(post, {
      payload: {
        reasonForImport: 'temporaryAdmissionHorses',
        temporaryAdmissionExitDate: EXIT_DATE_TEXT,
        temporaryAdmissionPortOfExit: ''
      }
    })
    expect(result.response.statusCode).toBe(400)
    expect(result.view.context.errors.temporaryAdmissionPortOfExit).toBe(
      copy.errors.portRequired
    )
    expect(result.after).toEqual(result.before)
  })
})

describe('POST import-reason — the reveal the reason opens', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should commit the transit reveal as the two answers behind its fields', async () => {
    const result = await driveHandler(post, {
      payload: {
        reasonForImport: 'transit',
        transitPortOfExit: 'GB DVR',
        transitDestinationCountry: 'IE'
      }
    })
    expect(result.after.portOfExit).toBe('GB DVR')
    expect(result.after.destinationCountry).toBe('IE')
  })

  it('Should commit a subdivision chosen as the transhipment destination country', async () => {
    const result = await driveHandler(post, {
      payload: {
        reasonForImport: 'transhipmentOrOnwardTravel',
        transhipmentDestinationCountry: 'ES-CN'
      }
    })
    expect(result.response.redirect).toBeDefined()
    expect(result.after.destinationCountry).toBe('ES-CN')
  })

  it('Should commit a subdivision chosen as the transit destination country', async () => {
    const result = await driveHandler(post, {
      payload: {
        reasonForImport: 'transit',
        transitPortOfExit: 'GB DVR',
        transitDestinationCountry: 'ES-CN'
      }
    })
    expect(result.response.redirect).toBeDefined()
    expect(result.after.destinationCountry).toBe('ES-CN')
  })

  it('Should drop the answers of the reason the user moved away from', async () => {
    const flipped = await driveHandler(post, {
      seed: {
        reasonForImport: 'transit',
        portOfExit: 'GB DVR',
        destinationCountry: 'IE'
      },
      payload: {
        reasonForImport: 'internalMarket',
        purposeInInternalMarket: 'breeding'
      }
    })
    expect(flipped.after.purposeInInternalMarket).toBe('breeding')
    expect(flipped.after.portOfExit).toBeUndefined()
    expect(flipped.after.destinationCountry).toBeUndefined()
  })

  it('Should commit the temporary-admission reveal as the two answers behind its fields', async () => {
    const result = await driveHandler(post, {
      payload: {
        reasonForImport: 'temporaryAdmissionHorses',
        temporaryAdmissionExitDate: EXIT_DATE_TEXT,
        temporaryAdmissionPortOfExit: 'GB DVR'
      }
    })
    expect(result.after.exitDate).toEqual(EXIT_DATE_PARTS)
    expect(result.after.portOfExit).toBe('GB DVR')
  })

  it('Should ignore a field belonging to a reason the user did not choose', async () => {
    const result = await driveHandler(post, {
      payload: {
        reasonForImport: 'transhipmentOrOnwardTravel',
        transhipmentDestinationCountry: 'FR',
        transitDestinationCountry: 'IE',
        transitPortOfExit: 'GB DVR'
      }
    })
    expect(result.response.redirect).toBeDefined()
    expect(result.after.destinationCountry).toBe('FR')
    expect(result.after.portOfExit).toBeUndefined()
  })
})

describe('GET import-reason — the port of exit and the purpose', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  const portChoicesAfterPrompt = (items) =>
    items.slice(1).map(({ value, text }) => ({ value, text }))

  it('Should offer the ports of exit that Arrival details offers as ports of entry, in the same order', async () => {
    const importReasonPage = await driveHandler(get)
    const arrivalDetailsPage = await driveHandler(
      portOfEntry.routes.find((route) => route.method === 'GET').handler
    )

    expect(
      portChoicesAfterPrompt(importReasonPage.view.context.portItems)
    ).toEqual(portChoicesAfterPrompt(arrivalDetailsPage.view.context.portItems))
    expect(importReasonPage.view.context.portItems.length).toBeGreaterThan(1)
  })

  it('Should leave every purpose unchecked when Internal market is chosen again after another reason was saved', async () => {
    const saved = await driveHandler(post, {
      seed: {
        reasonForImport: 'internalMarket',
        purposeInInternalMarket: 'breeding'
      },
      payload: {
        reasonForImport: 'transit',
        transitPortOfExit: 'GB DVR',
        transitDestinationCountry: 'FR',
        exit: 'hub'
      }
    })

    const reopened = await driveHandler(get, {
      seed: { ...saved.after, reasonForImport: 'internalMarket' }
    })

    expect(reopened.view.context.purposeOptions.length).toBeGreaterThan(0)
    expect(
      reopened.view.context.purposeOptions.map(({ checked }) => checked)
    ).toEqual(reopened.view.context.purposeOptions.map(() => false))
  })
})

describe('GET import-reason — the reveals prefill from the one answer behind them', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should offer a stored port of exit to both reveals that ask for it', async () => {
    const result = await driveHandler(get, {
      seed: { reasonForImport: 'transit', portOfExit: 'GB DVR' }
    })
    expect(result.view.context.values.transitPortOfExit).toBe('GB DVR')
    expect(result.view.context.values.temporaryAdmissionPortOfExit).toBe(
      'GB DVR'
    )
  })

  it('Should offer a stored exit date back to the temporary-admission reveal', async () => {
    const result = await driveHandler(get, {
      seed: {
        reasonForImport: 'temporaryAdmissionHorses',
        exitDate: EXIT_DATE_PARTS
      }
    })
    expect(result.view.context.exitDateField.value).toBe(EXIT_DATE_TEXT)
  })

  it('Should offer a stored destination country to both reveals that ask for it', async () => {
    const result = await driveHandler(get, {
      seed: {
        reasonForImport: 'transhipmentOrOnwardTravel',
        destinationCountry: 'IE'
      }
    })
    expect(result.view.context.values.transhipmentDestinationCountry).toBe('IE')
    expect(result.view.context.values.transitDestinationCountry).toBe('IE')
  })

  it('Should offer a stored subdivision back to both reveals, with no error', async () => {
    const result = await driveHandler(get, {
      seed: {
        reasonForImport: 'transhipmentOrOnwardTravel',
        destinationCountry: 'ES-CN'
      }
    })
    expect(result.view.context.values.transhipmentDestinationCountry).toBe(
      'ES-CN'
    )
    expect(result.view.context.values.transitDestinationCountry).toBe('ES-CN')
    expect(
      result.view.context.errors?.transhipmentDestinationCountry
    ).toBeUndefined()
    expect(
      result.view.context.errors?.transitDestinationCountry
    ).toBeUndefined()
  })
})

describe('GET import-reason — a stored destination country the reader no longer offers', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should blank the stale country in both country reveals so both selects render unselected', async () => {
    const result = await driveHandler(get, {
      seed: {
        reasonForImport: 'transhipmentOrOnwardTravel',
        destinationCountry: 'ZZ'
      }
    })

    expect(result.view.context.values.transhipmentDestinationCountry).toBe('')
    expect(result.view.context.values.transitDestinationCountry).toBe('')
    expect(
      result.view.context.countryItems.find((item) => item.value === 'ZZ')
    ).toBeUndefined()
  })

  it('Should surface the error on the transhipment reveal field under a transhipment reason', async () => {
    const result = await driveHandler(get, {
      seed: {
        reasonForImport: 'transhipmentOrOnwardTravel',
        destinationCountry: 'ZZ'
      }
    })

    expect(result.view.context.errors.transhipmentDestinationCountry).toBe(
      copy.errors.countryNoLongerAvailable
    )
    expect(result.view.context.errors.transitDestinationCountry).toBeUndefined()
  })

  it('Should surface the stale-country error on the transit reveal destination country under a transit reason', async () => {
    const result = await driveHandler(get, {
      seed: { reasonForImport: 'transit', destinationCountry: 'ZZ' }
    })

    expect(result.view.context.errors.transitDestinationCountry).toBe(
      copy.errors.countryNoLongerAvailable
    )
    expect(
      result.view.context.errors.transhipmentDestinationCountry
    ).toBeUndefined()
  })

  it('Should surface no country error under a reason whose reveal does not ask the destination country', async () => {
    const result = await driveHandler(get, {
      seed: { reasonForImport: 'internalMarket', destinationCountry: 'ZZ' }
    })

    expect(
      result.view.context.errors.transhipmentDestinationCountry
    ).toBeUndefined()
    expect(result.view.context.errors.transitDestinationCountry).toBeUndefined()
  })

  it('Should leave the stored destination country intact — GET only reshapes what the page renders', async () => {
    const result = await driveHandler(get, {
      seed: {
        reasonForImport: 'transhipmentOrOnwardTravel',
        destinationCountry: 'ZZ'
      }
    })

    expect(result.before.destinationCountry).toBe('ZZ')
    expect(result.after.destinationCountry).toBe('ZZ')
  })
})

describe('GET import-reason — a stored port of exit the reader no longer offers', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should blank the stale port in both port reveals so both selects render unselected', async () => {
    const result = await driveHandler(get, {
      seed: { reasonForImport: 'transit', portOfExit: 'GB ZZZ' }
    })

    expect(result.view.context.values.transitPortOfExit).toBe('')
    expect(result.view.context.values.temporaryAdmissionPortOfExit).toBe('')
    expect(
      result.view.context.portItems.find((item) => item.value === 'GB ZZZ')
    ).toBeUndefined()
  })

  it('Should surface the stale-port error on the transit reveal port of exit under a transit reason', async () => {
    const result = await driveHandler(get, {
      seed: { reasonForImport: 'transit', portOfExit: 'GB ZZZ' }
    })

    expect(result.view.context.errors.transitPortOfExit).toBe(
      copy.errors.portNoLongerAvailable
    )
    expect(
      result.view.context.errors.temporaryAdmissionPortOfExit
    ).toBeUndefined()
  })

  it('Should surface the error on the temporary-admission reveal field under a temporary-admission reason', async () => {
    const result = await driveHandler(get, {
      seed: {
        reasonForImport: 'temporaryAdmissionHorses',
        portOfExit: 'GB ZZZ'
      }
    })

    expect(result.view.context.errors.temporaryAdmissionPortOfExit).toBe(
      copy.errors.portNoLongerAvailable
    )
    expect(result.view.context.errors.transitPortOfExit).toBeUndefined()
  })

  it('Should surface no port error under a reason whose reveal does not ask the port', async () => {
    const result = await driveHandler(get, {
      seed: { reasonForImport: 'internalMarket', portOfExit: 'GB ZZZ' }
    })

    expect(result.view.context.errors.transitPortOfExit).toBeUndefined()
    expect(
      result.view.context.errors.temporaryAdmissionPortOfExit
    ).toBeUndefined()
  })
})

describe('POST import-reason — a stale destination country submitted verbatim reads the same as empty', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should reject a payload with the stale code using the standard countryRequired copy', async () => {
    const result = await driveHandler(post, {
      seed: {
        reasonForImport: 'transhipmentOrOnwardTravel',
        destinationCountry: 'ZZ'
      },
      payload: {
        reasonForImport: 'transhipmentOrOnwardTravel',
        transhipmentDestinationCountry: 'ZZ'
      }
    })

    expect(result.response.statusCode).toBe(400)
    expect(result.view.context.errors.transhipmentDestinationCountry).toBe(
      copy.errors.countryRequired
    )
  })
})

describe('POST import-reason — Save and return to overview', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should still accept a Save and return to overview submit that names no reason at all', async () => {
    const result = await driveHandler(post, {
      payload: { reasonForImport: '', exit: 'hub' }
    })
    expect(result.response.redirect).toBeDefined()
  })

  it('Should refuse a transit reason with its port and country left blank, naming both, and save nothing', async () => {
    const result = await driveHandler(post, {
      payload: {
        reasonForImport: 'transit',
        transitPortOfExit: '',
        transitDestinationCountry: '',
        exit: 'hub'
      }
    })

    expect(result.response.statusCode).toBe(400)
    expect(result.view.context.errors).toEqual({
      transitPortOfExit: copy.errors.portRequired,
      transitDestinationCountry: copy.errors.countryRequired
    })
    expect(result.view.context.values.reasonForImport).toBe('transit')
    expect(result.after).toEqual(result.before)
  })

  it('Should refuse a transit reason with a destination country and no port of exit, naming the port and keeping the country', async () => {
    const result = await driveHandler(post, {
      payload: {
        reasonForImport: 'transit',
        transitPortOfExit: '',
        transitDestinationCountry: 'FR',
        exit: 'hub'
      }
    })

    expect(result.response.statusCode).toBe(400)
    expect(result.view.context.errors).toEqual({
      transitPortOfExit: copy.errors.portRequired
    })
    expect(result.view.context.values.transitDestinationCountry).toBe('FR')
    expect(result.after).toEqual(result.before)
  })

  it('Should clear the purpose saved for a reason no longer chosen when a transit reason with its answers is saved', async () => {
    const result = await driveHandler(post, {
      seed: {
        reasonForImport: 'internalMarket',
        purposeInInternalMarket: 'breeding'
      },
      payload: {
        reasonForImport: 'transit',
        transitPortOfExit: 'GB DVR',
        transitDestinationCountry: 'FR',
        exit: 'hub'
      }
    })

    expect(result.response).toEqual({ redirect: hubPath(result.journeyId) })
    expect(result.after.reasonForImport).toBe('transit')
    expect(result.after.purposeInInternalMarket).toBeUndefined()
  })

  it('Should refuse a date that names no day and save nothing', async () => {
    const result = await driveHandler(post, {
      payload: {
        reasonForImport: 'temporaryAdmissionHorses',
        temporaryAdmissionExitDate: '31/2/2026',
        temporaryAdmissionPortOfExit: 'GB DVR',
        exit: 'hub'
      }
    })

    expect(result.response.statusCode).toBe(400)
    expect(result.view.context.errors.temporaryAdmissionExitDate).toBe(
      copy.errors.dateInvalid
    )
    expect(result.after).toEqual(result.before)
  })

  it('Should refuse a port that is not on the list and save nothing', async () => {
    const result = await driveHandler(post, {
      payload: {
        reasonForImport: 'transit',
        transitPortOfExit: 'NOT-A-PORT',
        transitDestinationCountry: '',
        exit: 'hub'
      }
    })

    expect(result.response.statusCode).toBe(400)
    expect(result.view.context.errors.transitPortOfExit).toBe(
      copy.errors.portRequired
    )
    expect(result.after).toEqual(result.before)
  })

  it('Should keep refusing the blank reveal on Save and continue', async () => {
    const result = await driveHandler(post, {
      payload: {
        reasonForImport: 'transit',
        transitPortOfExit: '',
        transitDestinationCountry: ''
      }
    })

    expect(result.response.statusCode).toBe(400)
    expect(result.view.context.errors.transitPortOfExit).toBe(
      copy.errors.portRequired
    )
    expect(result.after).toEqual(result.before)
  })
})

describe('import-reason — the Back link', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  const seed = {
    countryOfOrigin: 'FR',
    commodityLines: [FELIS_CATUS_ROW]
  }

  it('Should keep Back on the page saved when the page is shown again after a refusal', async () => {
    const result = await driveHandler(post, {
      seed,
      payload: { reasonForImport: UNOFFERED_REASON },
      startingFrom: [
        { query: trailQuery(TRAIL_START.overview, commoditiesPage.slug) }
      ]
    })

    expect(result.response.statusCode).toBe(400)
    expectBackLinkIsPath(
      result,
      withTrail(pagePath(result.journeyId, commoditiesPage.slug), [
        TRAIL_START.overview
      ])
    )
  })

  itSendsBackToWhereTheTraderCameFrom(get, {
    seed,
    previousPage: commoditiesPage.slug
  })
})
