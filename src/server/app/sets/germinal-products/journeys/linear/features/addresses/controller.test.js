import { describe, expect, it } from 'vitest'

import { useGerminalProductsSet } from '../../../../test-support.js'
import { SET_ID } from '../../../../set.js'
import { addressHandshakeTokensCookie } from '../../../../../../engine/persistence/session.js'
import {
  driveHandler,
  expectOneLogged,
  expectOneRefusalLogged,
  expectRecoverableSaveFallback,
  loggedBackendRefusal,
  refusingSaves,
  resetMocksAndConfigAfterTests,
  useStubbedJourney
} from '../../../../../../engine/test-support.js'
import {
  addressBookAnswering,
  addressBookPage
} from '../../../../../../engine/address-book-test-support.js'
import { useInsFrontendBaseUrl } from '../../../../../../../common/test-helpers/use-ins-frontend-base-url.js'
import { hubPath, pagePath } from '../../../../../../shared/paths.js'
import { REMOVE_REFUSAL } from '../../../../../../shared/consignment-addresses/page-controller.js'
import {
  removeActionFor,
  sameAsActionFor
} from '../../../../../../shared/consignment-addresses/page-actions.js'
import { ADDRESS_LANDING } from '../../../../../../shared/consignment-addresses/ins-handshake.js'
import { addedAddressBannerState } from '../../../../../../shared/consignment-addresses/test-support.js'
import { consignor } from '../../../../obligations/index.js'
import { dispatchPages } from '../index.js'
import * as addressReturn from './address-return/controller.js'
import * as partyPicker from './party-picker/party-picker.controller.js'
import * as addresses from './controller.js'
import { copy } from './copy/copy.en.js'
import { PARTIES } from './parties.js'

useGerminalProductsSet()

const getAddresses = addresses.routes.find(
  (route) => route.method === 'GET'
).handler
const postAddresses = addresses.routes.find(
  (route) => route.method === 'POST'
).handler
const returnFromAddressBook = addressReturn.routes[0].handler
const getConsignorPicker = partyPicker.routes.find(
  (route) => route.method === 'GET' && route.path.endsWith('consignors/select')
).handler

const ORIGIN_FARM = 'Origin Farm'
const SENDER_LTD = 'Sender Ltd'

const sectionsOf = (result) => result.view.context.sections

const addressOf = (name) => ({
  name,
  phone: '01632 960000',
  email: 'party@example.com',
  address: {
    addressLine1: '2 Origin Lane',
    townOrCity: 'Bern',
    postcode: '30055',
    countryCode: 'CH'
  }
})

const EVERY_PARTY_HELD = {
  placeOfOrigin: addressOf(ORIGIN_FARM),
  consignor: addressOf(SENDER_LTD),
  consignee: addressOf('Buyer Ltd'),
  importer: addressOf('Importer Ltd'),
  placeOfDestination: addressOf('Destination Yard')
}

describe('GET germinal addresses', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should list exactly the five parties in order, each with the germinal hint and an add link under the germinal notification', async () => {
    const result = await driveHandler(getAddresses)

    expect(
      sectionsOf(result).map(({ title, hint, addLink }) => ({
        title,
        hint,
        href: addLink.href
      }))
    ).toEqual(
      [
        [
          'Place of origin',
          'The address where the consignment begins its journey to Great Britain',
          'place-of-origin/select'
        ],
        [
          'Consignor',
          'This is the sender of the consignment.',
          'consignors/select'
        ],
        [
          'Consignee',
          'This is the receiver or buyer of the consignment being shipped or transported.',
          'consignees/select'
        ],
        [
          'Importer',
          'This is usually the same as the consignee. You can select a different person if needed.',
          'importers/select'
        ],
        [
          'Place of destination',
          'This is where the consignment will be unloaded. If a health certificate is required, it will show this address.',
          'destinations/select'
        ]
      ].map(([title, hint, slug]) => ({
        title,
        hint,
        href: pagePath(result.journeyId, slug)
      }))
    )
  })

  it('Should carry the germinal set base on every add link', async () => {
    const result = await driveHandler(getAddresses)

    for (const { addLink } of sectionsOf(result)) {
      expect(addLink.href).toMatch(/^\/germinal-products\/notifications\//)
    }
  })

  it('Should give a section holding an address a Change link under the germinal notification and a remove action', async () => {
    const result = await driveHandler(getAddresses, { seed: EVERY_PARTY_HELD })

    for (const section of sectionsOf(result)) {
      expect(section.chosen.changeHref).toMatch(
        /^\/germinal-products\/notifications\//
      )
      expect(section.chosen.removeAction).toBe(removeActionFor(section.id))
    }
  })

  it('Should offer same-as on the consignor once a place of origin is held and on the importer and destination once a consignee is held', async () => {
    const result = await driveHandler(getAddresses, {
      seed: {
        placeOfOrigin: EVERY_PARTY_HELD.placeOfOrigin,
        consignee: EVERY_PARTY_HELD.consignee
      }
    })

    const sameAsOf = (partyId) =>
      sectionsOf(result).find(({ id }) => id === partyId).sameAs
    expect(sameAsOf('consignor').label).toBe(copy.page.sameAs.placeOfOrigin)
    expect(sameAsOf('importer').label).toBe(copy.page.sameAs.consignee)
    expect(sameAsOf('placeOfDestination').label).toBe(
      copy.page.sameAs.consignee
    )
  })
})

describe('POST germinal addresses, same as', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should copy the place of origin into the consignor and redirect to the germinal addresses page', async () => {
    const result = await driveHandler(postAddresses, {
      seed: { placeOfOrigin: EVERY_PARTY_HELD.placeOfOrigin },
      payload: { action: sameAsActionFor('consignor') }
    })

    expect(result.response.redirect).toBe(
      pagePath(result.journeyId, 'addresses')
    )
    expect(result.after.consignor.name).toBe(ORIGIN_FARM)
  })
})

describe('POST germinal addresses, remove', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  it('Should clear the removed party, keep every other party and redirect to the germinal addresses page', async () => {
    const result = await driveHandler(postAddresses, {
      seed: EVERY_PARTY_HELD,
      payload: { action: removeActionFor('consignee') }
    })

    expect(result.response.redirect).toBe(
      pagePath(result.journeyId, 'addresses')
    )
    expect(result.after.consignee).toBeUndefined()
    expect(result.after.placeOfOrigin.name).toBe(ORIGIN_FARM)
    expect(result.after.consignor.name).toBe(SENDER_LTD)
    expect(result.after.importer.name).toBe('Importer Ltd')
    expect(result.after.placeOfDestination.name).toBe('Destination Yard')
  })

  it('Should refuse removing a party that holds no address, change nothing and log the refusal', async () => {
    const result = await driveHandler(postAddresses, {
      seed: { consignor: EVERY_PARTY_HELD.consignor },
      payload: { action: removeActionFor('consignee') }
    })

    expect(result.response.redirect).toBe(
      pagePath(result.journeyId, 'addresses')
    )
    expect(result.after.consignor.name).toBe(SENDER_LTD)
    expectOneRefusalLogged(result.logger, {
      journeyId: result.journeyId,
      errorCodes: [],
      reason: REMOVE_REFUSAL.partyEmpty,
      targetPartyId: 'consignee'
    })
  })

  it('Should refuse removing a party the page does not offer, change nothing and log the refusal', async () => {
    const result = await driveHandler(postAddresses, {
      seed: EVERY_PARTY_HELD,
      payload: { action: removeActionFor('cph') }
    })

    expect(result.after.consignor.name).toBe(SENDER_LTD)
    expectOneRefusalLogged(result.logger, {
      journeyId: result.journeyId,
      errorCodes: [],
      reason: REMOVE_REFUSAL.partyNotOffered,
      targetPartyId: 'cph'
    })
  })

  it('Should keep the party and show the recoverable banner when saving the removal fails', async () => {
    const failure = loggedBackendRefusal('save answers')
    const result = await driveHandler(postAddresses, {
      seed: EVERY_PARTY_HELD,
      payload: { action: removeActionFor('consignee') },
      startingFrom: [refusingSaves(failure)]
    })

    expect(result.after.consignee.name).toBe('Buyer Ltd')
    expectRecoverableSaveFallback(result, { targetPartyId: 'consignee' })
  })
})

describe('germinal party picker, add a new address', () => {
  useStubbedJourney(SET_ID, dispatchPages)
  resetMocksAndConfigAfterTests()
  const setInsFrontendBaseUrl = useInsFrontendBaseUrl()

  it('Should open the INS add page carrying the germinal products journey type and the consignor fulfilment id', async () => {
    setInsFrontendBaseUrl('http://localhost:3002')
    addressBookAnswering(addressBookPage())

    const result = await driveHandler(getConsignorPicker)

    const addAddressUrl = new URL(result.view.context.addAddressHref)
    expect(addAddressUrl.origin).toBe('http://localhost:3002')
    expect(addAddressUrl.pathname).toBe('/address-book/add')
    expect(addAddressUrl.searchParams.get('journey-type')).toBe(
      'gbn-ag-germinal-products'
    )
    expect(addAddressUrl.searchParams.get('notification-id')).toBe(
      result.journeyId
    )
    expect(addAddressUrl.searchParams.get('fulfilment-id')).toBe(consignor.id)
  })
})

describe('GET germinal address return', () => {
  useStubbedJourney(SET_ID, dispatchPages)
  resetMocksAndConfigAfterTests()

  const handshakeToken = 'handshake-token-value'
  const newAddressId = 'new-address-id'

  const handshakeState = () => ({
    [addressHandshakeTokensCookie()]: { [consignor.id]: handshakeToken }
  })

  const returnedQuery = (landing) => ({
    'fulfilment-id': consignor.id,
    'handshake-token': handshakeToken,
    addressId: newAddressId,
    landing
  })

  const newAddressBody = () =>
    JSON.stringify({
      id: newAddressId,
      name: 'New Farm',
      deleted: false,
      roles: [],
      addressLine1: '1 Test Lane',
      townOrCity: 'Carlisle',
      postcode: 'CA1 1AA',
      countryCode: 'GB'
    })

  it('Should save the returned address on the germinal notification and land on its addresses page with the added banner', async () => {
    addressBookAnswering({ body: newAddressBody() })

    const result = await driveHandler(returnFromAddressBook, {
      query: returnedQuery(ADDRESS_LANDING.SELECT),
      state: handshakeState()
    })

    expect(result.response.redirect).toBe(
      pagePath(result.journeyId, 'addresses')
    )
    expect(result.response.redirect).toMatch(/^\/germinal-products\//)
    expect(result.after.consignor.address).toMatchObject({
      townOrCity: 'Carlisle',
      postcode: 'CA1 1AA'
    })
    expect(result.cookies).toEqual(addedAddressBannerState('New Farm'))
    expectOneLogged(result.logger, {
      level: 'info',
      fields: {
        journeyId: result.journeyId,
        partyId: 'consignor',
        landing: 'select',
        addressId: newAddressId
      },
      message: 'Returned from the address book'
    })
  })

  it('Should return to the germinal overview of the notification on cancel', async () => {
    const result = await driveHandler(returnFromAddressBook, {
      query: {
        'fulfilment-id': consignor.id,
        'handshake-token': handshakeToken,
        landing: ADDRESS_LANDING.CANCEL
      },
      state: handshakeState()
    })

    expect(result.response.redirect).toBe(hubPath(result.journeyId))
    expect(result.response.redirect).toMatch(/^\/germinal-products\//)
  })
})

describe('the germinal party table', () => {
  it('Should hold the five parties the page lists', () => {
    expect(PARTIES.map(({ id }) => id)).toEqual([
      'placeOfOrigin',
      'consignor',
      'consignee',
      'importer',
      'placeOfDestination'
    ])
  })
})
