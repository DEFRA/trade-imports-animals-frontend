import { describe, expect, it } from 'vitest'

import {
  COMMERCIAL,
  PRIVATE
} from '../../../../../../../services/transporters/index.js'
import {
  commercialAddress,
  privateAddress
} from '../../../../../../../services/transporters/test-support.js'
import {
  listedRecordOfSavedTransporter,
  transporterAnswer
} from './transporter-record.js'

const aberdeenName = 'Aberdeen Livestock Ltd'
const garciaName = 'García Livestock Transport SL'

describe('#transporterAnswer', () => {
  it('Should answer a private pick with the private transporter’s name and address alone', () => {
    const record = {
      id: 'aberdeen-livestock',
      type: PRIVATE,
      name: aberdeenName,
      address: privateAddress
    }

    const answer = transporterAnswer(record)

    expect(answer).toEqual({
      transporterType: PRIVATE,
      privateTransporter: {
        name: aberdeenName,
        address: privateAddress
      }
    })
    expect(answer.privateTransporter.address).not.toBe(record.address)
  })

  it('Should answer a commercial pick with the name, address and approval number and nothing private', () => {
    const record = {
      id: 'garcia-livestock-transport',
      type: COMMERCIAL,
      name: garciaName,
      approvalNumber: 'ES-T2-45001294',
      address: commercialAddress
    }

    const answer = transporterAnswer(record)

    expect(answer).toEqual({
      transporterType: COMMERCIAL,
      commercialTransporter: {
        name: garciaName,
        address: commercialAddress,
        approvalNumber: 'ES-T2-45001294'
      }
    })
    expect(answer.commercialTransporter.address).not.toBe(record.address)
  })
})

describe('#listedRecordOfSavedTransporter', () => {
  const records = [
    { id: 'aberdeen-livestock', name: aberdeenName },
    { id: 'garcia-livestock-transport', name: garciaName }
  ]

  const savedAs = (name) => ({
    transporterType: PRIVATE,
    privateTransporter: { name }
  })

  it('Should return the listed record carrying the saved name, however it is typed', () => {
    expect(
      listedRecordOfSavedTransporter(
        records,
        savedAs('  aberdeen   LIVESTOCK ltd ')
      )
    ).toBe(records[0])
  })

  it('Should return nothing when no listed record carries the saved name', () => {
    expect(
      listedRecordOfSavedTransporter(records, savedAs('Ghost Transport'))
    ).toBeUndefined()
  })

  it('Should return nothing when no transporter is saved', () => {
    expect(listedRecordOfSavedTransporter(records, {})).toBeUndefined()
  })
})
