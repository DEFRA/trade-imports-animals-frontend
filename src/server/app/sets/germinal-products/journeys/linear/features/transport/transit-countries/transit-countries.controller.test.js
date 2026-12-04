import { describe, expect, it } from 'vitest'

import {
  completeGerminalNotification,
  germinalBovineLine,
  useGerminalProductsSet
} from '../../../../../test-support.js'
import { SET_ID } from '../../../../../set.js'
import {
  driveHandler,
  postHandlerOf,
  useStubbedJourney
} from '../../../../../../../engine/test-support.js'
import { HTTP_STATUS_BAD_REQUEST } from '../../../../../../../lib/http-status.js'
import * as countries from '../../../../../../../services/countries/index.js'
import { hubPath } from '../../../../../../../shared/paths.js'
import { dispatchPages } from '../../index.js'
import * as transitCountries from './transit-countries.controller.js'
import {
  COUNTRY_FIELD,
  MAX_TRANSITED_COUNTRIES
} from './transit-countries.controller.js'

const post = postHandlerOf(transitCountries)

const codes = (
  await countries.countryAndSubdivisionOptionsNamedWithCountry()
).map((option) => option.value)

const seedBy = (meansOfTransport) => ({
  ...completeGerminalNotification([germinalBovineLine]),
  meansOfTransport
})

useGerminalProductsSet()
useStubbedJourney(SET_ID, dispatchPages)

describe('germinal POST transit-countries', () => {
  it('Should refuse saving more than twelve countries with Select up to 12 countries, committing nothing', async () => {
    const result = await driveHandler(post, {
      seed: seedBy('ROAD_VEHICLE'),
      payload: {
        transitedCountries: codes.slice(0, MAX_TRANSITED_COUNTRIES + 1)
      }
    })

    expect(result.response.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
    expect(result.view.context.errors[COUNTRY_FIELD]).toBe(
      'Select up to 12 countries'
    )
    expect(result.after).toEqual(result.before)
  })

  it.each([
    ['nothing chosen', [], '', 'Enter a country to add'],
    [
      'a country not offered',
      [],
      'NOT-OFFERED',
      'Select countries from the list'
    ],
    ['France already added', ['FR'], 'FR', 'You have already added France']
  ])(
    'Should refuse adding %s with its message, adding nothing to the list',
    async (_name, transitedCountries, transitedCountry, message) => {
      const result = await driveHandler(post, {
        seed: seedBy('ROAD_VEHICLE'),
        payload: { action: 'add', transitedCountries, transitedCountry }
      })

      expect(result.response.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
      expect(result.view.context.errors[COUNTRY_FIELD]).toBe(message)
      expect(result.view.context.selectedCountries).toEqual(transitedCountries)
    }
  )

  it.each([
    ['Air', 'AIRPLANE'],
    ['Sea', 'VESSEL'],
    ['no means chosen', undefined]
  ])(
    'Should redirect to the overview and save nothing when posted with %s',
    async (_name, meansOfTransport) => {
      const result = await driveHandler(post, {
        seed: seedBy(meansOfTransport),
        payload: { transitedCountries: ['FR'] }
      })

      expect(result.response).toEqual({ redirect: hubPath(result.journeyId) })
      expect(result.after).toEqual(result.before)
    }
  )
})
