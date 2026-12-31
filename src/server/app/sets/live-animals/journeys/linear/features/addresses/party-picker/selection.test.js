import { describe, expect, it } from 'vitest'

import { config } from '../../../../../../../../../config/config.js'
import {
  fetchMock,
  resetMocksAndConfigAfterTests
} from '../../../../../../../engine/test-support.js'
import { partyOf } from '../parties.js'
import { answerFor, chosenPartyFor } from './selection.js'

const ORIGIN_FARM_ID = 'origin-farm'
const ORIGIN_FARM_NAME = 'Origin Farm'
const ORIGIN = partyOf('placeOfOrigin')

const liveRecord = (overrides = {}) => ({
  id: ORIGIN_FARM_ID,
  name: ORIGIN_FARM_NAME,
  deleted: false,
  address: {
    addressLine1: '1 Farm Lane',
    addressLine2: 'Rural Route',
    townOrCity: 'Cork',
    county: 'County Cork',
    postcode: 'V95 X7P2',
    countryCode: 'IE',
    country: 'Ireland',
    phone: '+353 1 234 5678',
    email: 'farm@example.com'
  },
  ...overrides
})

const addressBookHolding = (record) => {
  config.set('stubMode', false)
  fetchMock.enableMocks()
  fetchMock.mockResponse(async ({ url }) => ({
    body: JSON.stringify(
      url.includes('/addresses/')
        ? {
            ...record.address,
            id: record.id,
            name: record.name,
            deleted: record.deleted,
            roles: []
          }
        : []
    )
  }))
}

describe('chosenPartyFor', () => {
  resetMocksAndConfigAfterTests()

  it('Should give the address book record held under the selected id', async () => {
    addressBookHolding(liveRecord())

    const chosen = await chosenPartyFor('org-001', ORIGIN_FARM_ID)

    expect(chosen).toMatchObject({ id: ORIGIN_FARM_ID, name: ORIGIN_FARM_NAME })
  })

  it('Should treat a soft-deleted record as no selection', async () => {
    addressBookHolding(liveRecord({ deleted: true }))

    expect(await chosenPartyFor('org-001', ORIGIN_FARM_ID)).toBeUndefined()
  })

  it('Should give nothing when nothing is selected, without reaching the address book', async () => {
    config.set('stubMode', false)

    expect(await chosenPartyFor('org-001', '')).toBeUndefined()
  })
})

describe('answerFor', () => {
  it('Should copy the picked record onto the answer, noting which record it was picked from', () => {
    expect(answerFor(ORIGIN, liveRecord())).toEqual({
      pickedFromId: ORIGIN_FARM_ID,
      name: ORIGIN_FARM_NAME,
      phone: '+353 1 234 5678',
      email: 'farm@example.com',
      address: {
        addressLine1: '1 Farm Lane',
        addressLine2: 'Rural Route',
        townOrCity: 'Cork',
        county: 'County Cork',
        postcode: 'V95 X7P2',
        countryCode: 'IE'
      }
    })
  })
})
