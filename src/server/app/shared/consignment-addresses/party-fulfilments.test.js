import { describe, expect, it } from 'vitest'

import { feature, scalar } from '../../bridge/fulfilment-bindings.js'
import { buildPartyTable } from './party-table.js'
import { buildPartyFulfilments } from './party-fulfilments.js'

const PARTY_IDS = [
  'placeOfOrigin',
  'consignor',
  'consignee',
  'importer',
  'placeOfDestination'
]

const { partyOf } = buildPartyTable(
  Object.fromEntries(PARTY_IDS.map((id) => [id, { title: id }]))
)

const obligationFor = (partyId) => ({ id: `fulfilment-of-${partyId}` })

const scalarBindings = feature(
  'addresses',
  PARTY_IDS.map((field) => scalar({ field, obligation: obligationFor(field) }))
)

describe('buildPartyFulfilments', () => {
  const { partyForFulfilmentId, fulfilmentIdForParty } = buildPartyFulfilments(
    scalarBindings,
    partyOf
  )

  it.each(PARTY_IDS)(
    'maps the fulfilment id of %s to that party',
    (partyId) => {
      expect(partyForFulfilmentId(obligationFor(partyId).id).id).toBe(partyId)
    }
  )

  it.each(PARTY_IDS)('maps the party %s to its fulfilment id', (partyId) => {
    expect(fulfilmentIdForParty(partyOf(partyId))).toBe(
      obligationFor(partyId).id
    )
  })

  it('maps a party it does not know to no fulfilment id', () => {
    expect(fulfilmentIdForParty({ id: 'unknown-party' })).toBeUndefined()
    expect(partyForFulfilmentId('unknown-fulfilment')).toBeUndefined()
  })

  it('refuses a binding that is not scalar', () => {
    const groupedBindings = {
      bindings: [{ kind: 'grouped', field: 'consignor' }]
    }

    expect(() => buildPartyFulfilments(groupedBindings, partyOf)).toThrow(
      'Party fulfilment mapping only supports scalar bindings; consignor is grouped'
    )
  })
})
