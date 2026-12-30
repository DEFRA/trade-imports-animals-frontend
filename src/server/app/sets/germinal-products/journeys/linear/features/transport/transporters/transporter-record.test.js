import { describe, expect, it } from 'vitest'

import {
  COMMERCIAL,
  PRIVATE
} from '../../../../../../../services/transporters/index.js'
import {
  commercialAddress,
  privateAddress
} from '../../../../../../../services/transporters/test-support.js'
import { idEntryOf, transporterAnswer } from './transporter-record.js'

describe('#transporterAnswer', () => {
  it('Should answer a private pick with the private transporter alone, holding the record id', () => {
    const record = {
      id: 'aberdeen-livestock',
      type: PRIVATE,
      name: 'Aberdeen Livestock Ltd',
      address: privateAddress
    }

    const answer = transporterAnswer(record)

    expect(answer).toEqual({
      transporterType: PRIVATE,
      privateTransporter: {
        id: 'aberdeen-livestock',
        name: 'Aberdeen Livestock Ltd',
        address: privateAddress
      }
    })
    expect(answer).not.toHaveProperty('commercialTransporter')
    expect(answer.privateTransporter).not.toHaveProperty('approvalNumber')
    expect(answer.privateTransporter.address).not.toBe(record.address)
  })

  it('Should answer a commercial pick with the record id, the approval number and nothing private', () => {
    const record = {
      id: 'garcia-livestock-transport',
      type: COMMERCIAL,
      name: 'García Livestock Transport SL',
      approvalNumber: 'ES-T2-45001294',
      address: commercialAddress
    }

    const answer = transporterAnswer(record)

    expect(answer).toEqual({
      transporterType: COMMERCIAL,
      commercialTransporter: {
        id: 'garcia-livestock-transport',
        name: 'García Livestock Transport SL',
        address: commercialAddress,
        approvalNumber: 'ES-T2-45001294'
      }
    })
    expect(answer).not.toHaveProperty('privateTransporter')
    expect(answer.commercialTransporter.address).not.toBe(record.address)
  })
})

describe('#idEntryOf', () => {
  it('Should hold the id once the address book has given one', () => {
    expect(idEntryOf('abc')).toEqual({ id: 'abc' })
  })

  it('Should hold nothing before the address book has given one', () => {
    expect(idEntryOf(undefined)).toEqual({})
  })
})
