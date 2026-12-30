import { describe, expect, it } from 'vitest'

import {
  germinalEarlierAnswers,
  useGerminalProductsSet
} from '../../../../../test-support.js'
import { SET_ID } from '../../../../../set.js'
import {
  driveHandler,
  getHandlerOf,
  useStubbedJourney
} from '../../../../../../../engine/test-support.js'
import * as countries from '../../../../../../../services/countries/index.js'
import { PRIVATE } from '../../../../../../../services/transporters/index.js'
import { dispatchPages } from '../../index.js'
import { copy } from '../copy/copy.en.js'
import {
  itChecksThePhoneNumberCharacters,
  itKeepsTheAddressBookRecordIdOnTheSavedTransporter,
  itLandsOnTheListWhenTheNotificationRefusesTheAddedTransporterId
} from '../test-support.js'
import * as privateTransporterDetails from './private-transporter-details.controller.js'

const get = getHandlerOf(privateTransporterDetails)
const post = privateTransporterDetails.routes.find(
  (route) => route.method === 'POST'
).handler

const NOT_OFFERED_COUNTRY = 'Zedland'

const PRIVATE_PAYLOAD = {
  nameOrOrganisationName: 'Jean Dupont',
  addressLine1: '10 Rue de la Ferme',
  townOrCity: 'Calais',
  postcode: '62100',
  country: 'France',
  phone: '+33 3 21 00 00 00',
  email: 'jean.dupont@example.fr'
}

const seedHoldingCountry = (country) => ({
  transporterType: PRIVATE,
  privateTransporter: {
    name: 'Jean Dupont',
    address: {
      addressLine1: '10 Rue de la Ferme',
      townOrCity: 'Calais',
      postcode: '62100',
      country,
      phone: '+33 3 21 00 00 00',
      email: 'jean.dupont@example.fr'
    }
  }
})

useGerminalProductsSet()
useStubbedJourney(SET_ID, dispatchPages)

describe('germinal GET transporters/add/private with a saved country no longer offered', () => {
  it('Should open the country select on the United Kingdom, offering no option for the saved country, with the country-no-longer-available error', async () => {
    const result = await driveHandler(get, {
      seed: seedHoldingCountry(NOT_OFFERED_COUNTRY)
    })

    expect(result.view.context.values.country).toBe('')
    expect(
      result.view.context.countryItems.map((item) => item.value)
    ).not.toContain(NOT_OFFERED_COUNTRY)
    expect(
      result.view.context.countryItems.filter((item) => item.selected)
    ).toEqual([
      {
        value: countries.UNITED_KINGDOM,
        text: countries.UNITED_KINGDOM,
        selected: true
      }
    ])
    expect(result.view.context.errors).toEqual({
      country:
        'The saved country is no longer available. Select a country from the list.'
    })
  })
})

itChecksThePhoneNumberCharacters({
  setId: SET_ID,
  dispatchPages,
  postHandler: post,
  transporterType: PRIVATE,
  answerKey: 'privateTransporter',
  seed: { ...germinalEarlierAnswers(), transporterType: PRIVATE },
  payload: PRIVATE_PAYLOAD,
  phoneFormatError: copy.privateTransporterDetails.errors.phoneFormat
})

itKeepsTheAddressBookRecordIdOnTheSavedTransporter({
  setId: SET_ID,
  dispatchPages,
  postHandler: post,
  transporterType: PRIVATE,
  answerKey: 'privateTransporter',
  seed: { transporterType: PRIVATE },
  payload: PRIVATE_PAYLOAD
})

itLandsOnTheListWhenTheNotificationRefusesTheAddedTransporterId({
  setId: SET_ID,
  dispatchPages,
  postHandler: post,
  transporterType: PRIVATE,
  answerKey: 'privateTransporter',
  payload: PRIVATE_PAYLOAD,
  enteredName: PRIVATE_PAYLOAD.nameOrOrganisationName
})
