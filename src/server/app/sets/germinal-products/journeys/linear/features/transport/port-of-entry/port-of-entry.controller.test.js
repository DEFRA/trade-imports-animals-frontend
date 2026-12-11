import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import {
  completeGerminalNotification,
  germinalBovineLine,
  useGerminalProductsSet
} from '../../../../../test-support.js'
import { SET_ID } from '../../../../../set.js'
import {
  driveHandler,
  getHandlerOf,
  postHandlerOf,
  useStubbedJourney
} from '../../../../../../../engine/test-support.js'
import { HTTP_STATUS_BAD_REQUEST } from '../../../../../../../lib/http-status.js'
import { pagePath } from '../../../../../../../shared/paths.js'
import { dispatchPages } from '../../index.js'
import { copy } from '../copy/copy.en.js'
import * as portOfEntry from './port-of-entry.controller.js'

const get = getHandlerOf(portOfEntry)
const post = postHandlerOf(portOfEntry)

const errors = copy.portOfEntry.errors
const AIR = 'AIRPLANE'
const OVER_58_CHARACTERS = 'X'.repeat(59)
const BLANK_DATE = { day: '', month: '', year: '' }

const summaryOf = (result) => result.view.context.errorSummary.errorList

useGerminalProductsSet()

describe('germinal port-of-entry — the arrival date window', () => {
  const now = new Date('2026-08-12T09:00:00Z')

  beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(now)
  })
  useStubbedJourney(SET_ID, dispatchPages)
  afterAll(() => vi.useRealTimers())

  it('Should refuse an arrival date after the window and transport answers of 59 characters with their own messages in the summary and inline, keep what was entered and save nothing', async () => {
    const result = await driveHandler(post, {
      payload: {
        arrivalDateAtPort: '13/2/2027',
        meansOfTransport: AIR,
        transportIdentification: OVER_58_CHARACTERS,
        transportDocumentReference: OVER_58_CHARACTERS
      }
    })

    const outOfWindow =
      'Arrival date at port of entry must be between 5/8/2026 and 12/2/2027'
    expect(result.response.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
    expect(result.view.context.errors).toEqual({
      arrivalDateAtPort: outOfWindow,
      transportIdentification: errors.identificationMaxLength,
      transportDocumentReference: errors.documentReferenceMaxLength
    })
    expect(summaryOf(result)).toEqual([
      { text: outOfWindow, href: '#arrivalDateAtPort' },
      {
        text: 'Transport identification must be 58 characters or less',
        href: '#transportIdentification'
      },
      {
        text: 'Transport document reference must be 58 characters or less',
        href: '#transportDocumentReference'
      }
    ])
    expect(result.view.context.arrivalDate.errorMessage).toEqual({
      text: outOfWindow
    })
    expect(result.view.context.values).toMatchObject({
      arrivalDateAtPort: '13/2/2027',
      transportIdentification: OVER_58_CHARACTERS,
      transportDocumentReference: OVER_58_CHARACTERS
    })
    expect(result.after).toEqual(result.before)
  })

  it('Should name a saved arrival date that has left the window and a saved port no longer offered, in the summary and on each field, when the page reopens', async () => {
    const result = await driveHandler(get, {
      seed: {
        arrivalDateAtPort: { day: '4', month: '8', year: '2026' },
        portOfEntry: 'GB ZZZ',
        meansOfTransport: AIR
      }
    })

    expect(result.view.context.errors).toEqual({
      arrivalDateAtPort:
        'The saved arrival date is no longer a date you can choose. Enter a new arrival date.',
      portOfEntry:
        'The saved port of entry is no longer available. Select a port from the list.'
    })
    expect(summaryOf(result).map(({ text }) => text)).toEqual([
      errors.arrivalDateNoLongerInWindow,
      errors.portNoLongerAvailable
    ])
    expect(result.view.context.arrivalDate.errorMessage).toEqual({
      text: errors.arrivalDateNoLongerInWindow
    })
  })
})

describe('germinal port-of-entry — what the page needs before it goes on', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should go on to the transporter list with no error when only a means of transport is chosen, saving the other arrival answers blank', async () => {
    const result = await driveHandler(post, {
      seed: completeGerminalNotification([germinalBovineLine]),
      payload: { meansOfTransport: AIR }
    })

    expect(result.view).toBeUndefined()
    expect(result.response.redirect).toBe(
      `${pagePath(result.journeyId, 'transporters')}?from=port-of-entry`
    )
    expect(result.after).toMatchObject({
      meansOfTransport: AIR,
      arrivalDateAtPort: BLANK_DATE,
      portOfEntry: '',
      transportIdentification: '',
      transportDocumentReference: ''
    })
  })

  it('Should refuse Save and return to overview with an arrival date of 31/02/2026 and no means of transport, showing both messages in the summary and inline, keeping the date entered and saving nothing', async () => {
    const result = await driveHandler(post, {
      payload: { arrivalDateAtPort: '31/02/2026', exit: 'hub' }
    })

    expect(result.response.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
    expect(result.view.context.errors).toEqual({
      arrivalDateAtPort: 'Enter a real arrival date',
      meansOfTransport: 'Select a means of transport to the port of entry'
    })
    expect(summaryOf(result)).toEqual([
      { text: errors.arrivalDateInvalid, href: '#arrivalDateAtPort' },
      { text: errors.meansOfTransportRequired, href: '#meansOfTransport' }
    ])
    expect(result.view.context.arrivalDate.errorMessage).toEqual({
      text: errors.arrivalDateInvalid
    })
    expect(result.view.context.values.arrivalDateAtPort).toBe('31/02/2026')
    expect(result.after).toEqual(result.before)
  })
})

describe('germinal port-of-entry — the options offered', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should offer Select one, Air, Rail, Road and Sea as the means of transport, and Select a port first in the port list', async () => {
    const result = await driveHandler(get)

    expect(result.view.context.meansItems).toEqual([
      { value: '', text: 'Select one' },
      { value: 'AIRPLANE', text: 'Air', selected: false },
      { value: 'RAILWAY', text: 'Rail', selected: false },
      { value: 'ROAD_VEHICLE', text: 'Road', selected: false },
      { value: 'VESSEL', text: 'Sea', selected: false }
    ])
    expect(result.view.context.portItems[0]).toEqual({
      value: '',
      text: 'Select a port'
    })
  })
})
