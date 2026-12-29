import { SET_ID } from '../../../../../set.js'
import { describe, expect, it } from 'vitest'
import { CYA_SLUG } from '../../../../../../../shared/kit.js'
import { nunjucksConfig } from '../../../../../../../../../config/nunjucks/nunjucks.js'
import { documentOf } from '../../../../../../../../common/test-helpers/document-of.js'

import {
  driveHandler,
  reviewChangeLinkQuery,
  refusingSaves,
  expectOneSaveFallbackLogged,
  resetMocksAndConfigAfterTests,
  loggedBackendRefusal,
  useStubbedJourney
} from '../../../../../../../engine/test-support.js'
import {
  addressBookAnswering,
  addressBookRefusingAddresses,
  addressBookRequestUrls
} from '../../../../../../../engine/address-book-test-support.js'
import {
  HTTP_STATUS_BAD_REQUEST,
  HTTP_STATUS_INTERNAL_SERVER_ERROR
} from '../../../../../../../lib/http-status.js'
import { pagePath } from '../../../../../../../shared/paths.js'
import { dispatchPages } from '../../index.js'
import { PARTIES, partyOf } from '../parties.js'
import { addressesPage } from '../page.js'
import * as partyEdit from './party-edit.controller.js'
import {
  PHONE_WITH_EVERY_ALLOWED_SYMBOL,
  PHONE_WITH_LETTERS
} from '../../transport/fit/test-support.js'

const REVIEW_SLUG = 'notification-view'

const STORED = {
  name: 'Astra Rosales',
  phone: '01632 960000',
  email: 'astra@example.com',
  address: {
    addressLine1: '43 East Hague Extension',
    addressLine2: '',
    townOrCity: 'Bern',
    county: '',
    postcode: '30055',
    countryCode: 'CH'
  }
}

const FORM = {
  name: 'Astra Rosales AG',
  addressLine1: '45 East Hague Extension',
  addressLine2: 'Floor 2',
  townOrCity: 'Bern',
  county: 'Bern',
  postcode: '30056',
  countryCode: 'GB',
  phone: '01632 960001',
  email: 'office@astra.example.com'
}

const handlerFor = (method, party) =>
  partyEdit.routes.find(
    (route) => route.method === method && route.path.endsWith(party.editSlug)
  ).handler

const renderedCountrySelectOf = ({ view, context }) =>
  documentOf(
    nunjucksConfig.options.compileOptions.environment.render(`${view}.njk`, {
      ...context,
      getAssetPath: (asset) => `/assets/${asset}`
    })
  ).querySelector('#countryCode')

describe.each(PARTIES)('Edit $id address details', (party) => {
  useStubbedJourney(SET_ID, dispatchPages)
  resetMocksAndConfigAfterTests()

  const get = handlerFor('GET', party)
  const post = handlerFor('POST', party)

  it('Should pre-fill the form from the copy held on the notification', async () => {
    const result = await driveHandler(get, { seed: { [party.id]: STORED } })
    const { values, partyTitle } = result.view.context

    expect(partyTitle).toBe(party.title)
    expect(values).toEqual({
      name: 'Astra Rosales',
      addressLine1: '43 East Hague Extension',
      addressLine2: '',
      townOrCity: 'Bern',
      county: '',
      postcode: '30055',
      countryCode: 'CH',
      phone: '01632 960000',
      email: 'astra@example.com'
    })
  })

  it('Should send the trader to pick an address when none has been copied yet', async () => {
    const result = await driveHandler(get)

    expect(result.response).toEqual({
      redirect: pagePath(result.journeyId, party.slug)
    })
  })

  it('Should send the trader to pick an address, saving nothing, when a save arrives with no copy', async () => {
    const result = await driveHandler(post, {
      payload: FORM,
      startingFrom: [{ query: reviewChangeLinkQuery() }]
    })

    expect(result.response).toEqual({
      redirect: `${pagePath(result.journeyId, party.slug)}?from=${CYA_SLUG}`
    })
    expect(result.after[party.id]).toBeUndefined()
  })

  it('Should save the edited copy and return to where the trader came from', async () => {
    const result = await driveHandler(post, {
      seed: { [party.id]: STORED },
      payload: FORM,
      query: { return: REVIEW_SLUG }
    })

    expect(result.response).toEqual({
      redirect: pagePath(result.journeyId, REVIEW_SLUG)
    })
    expect(result.after[party.id]).toEqual({
      name: 'Astra Rosales AG',
      phone: '01632 960001',
      email: 'office@astra.example.com',
      address: {
        addressLine1: '45 East Hague Extension',
        addressLine2: 'Floor 2',
        townOrCity: 'Bern',
        county: 'Bern',
        postcode: '30056',
        countryCode: 'GB'
      }
    })
  })

  it('Should forget which record the copy was picked from, so the picker no longer pre-selects it', async () => {
    const result = await driveHandler(post, {
      seed: { [party.id]: { ...STORED, pickedFromId: 'origin-farm' } },
      payload: FORM
    })

    expect(result.after[party.id]).not.toHaveProperty('pickedFromId')
  })

  it('Should change only this notification, never the address book', async () => {
    addressBookAnswering({ status: 500 })

    const result = await driveHandler(post, {
      seed: { [party.id]: STORED },
      payload: FORM
    })

    expect(result.after[party.id].name).toBe(FORM.name)
    expect(addressBookRequestUrls()).toEqual([])
  })

  it('Should re-render with the address-book error messages and save nothing', async () => {
    const result = await driveHandler(post, {
      seed: { [party.id]: STORED },
      payload: { ...FORM, postcode: '', email: 'not-an-email' }
    })

    expect(result.response.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
    expect(result.view.context.errors).toEqual({
      postcode: 'Enter a postcode',
      email: 'Enter an email address in the correct format'
    })
    expect(result.view.context.errorSummary.errorList).toEqual([
      { text: 'Enter a postcode', href: '#postcode' },
      {
        text: 'Enter an email address in the correct format',
        href: '#email'
      }
    ])
    expect(result.view.context.values.postcode).toBe('')
    expect(result.after[party.id]).toEqual(STORED)
  })

  it('Should refuse a phone number holding letters with the format message at 400 and save nothing', async () => {
    const result = await driveHandler(post, {
      seed: { [party.id]: STORED },
      payload: { ...FORM, phone: PHONE_WITH_LETTERS }
    })

    expect(result.response.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
    expect(result.view.context.errors).toEqual({
      phone:
        'Enter a phone number, like 01632 960 001, 07700 900 982 or +44 808 157 0192'
    })
    expect(result.after[party.id]).toEqual(STORED)
  })

  it('Should save a 20-character phone number of digits, spaces and + ( ) -', async () => {
    const result = await driveHandler(post, {
      seed: { [party.id]: STORED },
      payload: { ...FORM, phone: PHONE_WITH_EVERY_ALLOWED_SYMBOL }
    })

    expect(result.after[party.id].phone).toBe(PHONE_WITH_EVERY_ALLOWED_SYMBOL)
  })

  it('Should leave the copy unchanged on Cancel', async () => {
    const result = await driveHandler(post, {
      seed: { [party.id]: STORED },
      payload: { ...FORM, cancel: 'true' }
    })

    expect(result.response).toEqual({
      redirect: pagePath(result.journeyId, addressesPage.slug)
    })
    expect(result.after[party.id]).toEqual(STORED)
  })
})

describe.each(['consignee', 'importer', 'placeOfDestination'])(
  'Edit %s address details — United Kingdom alone',
  (partyId) => {
    useStubbedJourney(SET_ID, dispatchPages)
    resetMocksAndConfigAfterTests()

    const party = partyOf(partyId)
    const UNITED_KINGDOM_ONLY_ITEMS = [
      { value: '', text: 'Select a country' },
      { value: 'GB', text: 'United Kingdom' }
    ]
    const get = handlerFor('GET', party)
    const post = handlerFor('POST', party)

    it('Should open a copy held outside the United Kingdom with no country selected, offering Select a country then United Kingdom alone', async () => {
      const result = await driveHandler(get, { seed: { [party.id]: STORED } })
      const countrySelect = renderedCountrySelectOf(result.view)

      expect(result.view.context.countryItems).toEqual(
        UNITED_KINGDOM_ONLY_ITEMS
      )
      expect(countrySelect.querySelector('option[selected]')).toBeNull()
      expect(countrySelect.value).toBe('')
    })

    it('Should open a copy held in the United Kingdom with United Kingdom selected', async () => {
      const result = await driveHandler(get, {
        seed: {
          [party.id]: {
            ...STORED,
            address: { ...STORED.address, countryCode: 'GB' }
          }
        }
      })

      expect(renderedCountrySelectOf(result.view).value).toBe('GB')
    })

    it('Should refuse a country other than the United Kingdom with Enter a country at 400, offer United Kingdom alone again and save nothing', async () => {
      const result = await driveHandler(post, {
        seed: { [party.id]: STORED },
        payload: { ...FORM, countryCode: 'CH' }
      })

      expect(result.response.statusCode).toBe(HTTP_STATUS_BAD_REQUEST)
      expect(result.view.context.errors).toEqual({
        countryCode: 'Enter a country'
      })
      expect(result.view.context.errorSummary.errorList).toEqual([
        { text: 'Enter a country', href: '#countryCode' }
      ])
      expect(result.view.context.countryItems).toEqual(
        UNITED_KINGDOM_ONLY_ITEMS
      )
      expect(result.after[party.id]).toEqual(STORED)
    })
  }
)

describe.each(['placeOfOrigin', 'consignor'])(
  'Edit %s address details — every address book country',
  (partyId) => {
    useStubbedJourney(SET_ID, dispatchPages)
    resetMocksAndConfigAfterTests()

    const party = partyOf(partyId)

    it('Should accept a country the address book allows outside the SPS origin block', async () => {
      addressBookRefusingAddresses()

      const result = await driveHandler(handlerFor('POST', party), {
        seed: { [party.id]: STORED },
        payload: { ...FORM, countryCode: 'US' }
      })

      expect(result.response).toEqual({
        redirect: pagePath(result.journeyId, 'addresses')
      })
      expect(result.after[party.id].address.countryCode).toBe('US')
    })

    it('Should offer the address-book country list on the form', async () => {
      addressBookRefusingAddresses()

      const result = await driveHandler(handlerFor('GET', party), {
        seed: { [party.id]: STORED }
      })

      expect(result.view.context.countryItems).toContainEqual({
        value: 'US',
        text: 'United States'
      })
    })
  }
)

describe('Edit address details — where the trader returns to', () => {
  useStubbedJourney(SET_ID, dispatchPages)
  resetMocksAndConfigAfterTests()

  const consignor = PARTIES.find((party) => party.id === 'consignor')
  const get = handlerFor('GET', consignor)
  const post = handlerFor('POST', consignor)

  it('Should point Back at the page named in the return parameter', async () => {
    const result = await driveHandler(get, {
      seed: { consignor: STORED },
      query: { return: REVIEW_SLUG }
    })

    expect(result.view.context.backLink).toBe(
      pagePath(result.journeyId, REVIEW_SLUG)
    )
  })

  it('Should carry the trail on the way back to the addresses page', async () => {
    const result = await driveHandler(post, {
      seed: { consignor: STORED },
      payload: FORM,
      query: { return: 'addresses' },
      startingFrom: [{ query: reviewChangeLinkQuery() }]
    })

    expect(result.response).toEqual({
      redirect: `${pagePath(result.journeyId, 'addresses')}?from=${CYA_SLUG}`
    })
  })

  it('Should ignore a return parameter that is not one of its own pages', async () => {
    const result = await driveHandler(post, {
      seed: { consignor: STORED },
      payload: FORM,
      query: { return: 'https://example.com/elsewhere' }
    })

    expect(result.response).toEqual({
      redirect: pagePath(result.journeyId, 'addresses')
    })
  })

  it('Should re-render the form when saving fails', async () => {
    const failure = loggedBackendRefusal('save answers')
    const result = await driveHandler(post, {
      seed: { consignor: STORED },
      payload: FORM,
      startingFrom: [refusingSaves(failure)]
    })

    expect(result.response.statusCode).toBe(HTTP_STATUS_INTERNAL_SERVER_ERROR)
    expect(result.view.context.recoverableError).toBe(true)
    expect(result.after.consignor).toEqual(STORED)
    expectOneSaveFallbackLogged(result.logger, {
      journeyId: result.journeyId
    })
  })
})
