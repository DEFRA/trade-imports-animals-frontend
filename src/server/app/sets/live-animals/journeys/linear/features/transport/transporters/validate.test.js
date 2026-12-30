import { describe, expect, it } from 'vitest'

import { cdpCheckedRecordingLogger } from '../../../../../../../../common/test-helpers/ecs-log-lines.js'

import {
  COMMERCIAL,
  PRIVATE
} from '../../../../../../../services/transporters/index.js'
import { copy } from '../copy/copy.en.js'
import { validation } from './validate.js'

const CAMPBELL_ID = 'j-and-g-campbell'
const CAMPBELL_NAME = 'J & G Campbell LTD'

const record = (id, name) => ({ id, name })

const requestWith = (organisationId) => ({
  auth: { credentials: { organisationId } },
  logger: cdpCheckedRecordingLogger()
})

const requestWithoutOrg = requestWith(undefined)

describe('#validation for transporters — onSubmit', () => {
  it('Should accept a picked id that is in the rendered records', async () => {
    const { errors } = await validation.onSubmit(
      { transporter: CAMPBELL_ID },
      { records: [record(CAMPBELL_ID, CAMPBELL_NAME)] }
    )
    expect(errors).toEqual({})
  })

  it('Should reject a picked id that is not on the rendered list', async () => {
    const { errors } = await validation.onSubmit(
      { transporter: 'not-a-row' },
      { records: [record(CAMPBELL_ID, CAMPBELL_NAME)] }
    )
    expect(errors).toMatchObject({
      transporter: copy.transporters.errors.transporterRequired
    })
  })

  it('Should reject a submission with no pick', async () => {
    const { errors } = await validation.onSubmit(
      {},
      { records: [record(CAMPBELL_ID, CAMPBELL_NAME)] }
    )
    expect(errors).toMatchObject({
      transporter: copy.transporters.errors.transporterRequired
    })
  })

  it('Should accept a picked id submitted with surrounding space', async () => {
    const { values, errors } = await validation.onSubmit(
      { transporter: `  ${CAMPBELL_ID}  ` },
      { records: [record(CAMPBELL_ID, CAMPBELL_NAME)] }
    )
    expect(errors).toEqual({})
    expect(values.transporter).toBe(CAMPBELL_ID)
  })
})

describe('#validation for transporters — onStored', () => {
  it('Should return no errors when nothing is stored', async () => {
    const { errors } = await validation.onStored(
      {},
      {
        request: requestWithoutOrg,
        storedAnswers: {}
      }
    )
    expect(errors).toEqual({})
  })

  it('Should accept a stored transporter whose id is still on the list', async () => {
    const stored = {
      transporterType: COMMERCIAL,
      commercialTransporter: { id: CAMPBELL_ID, name: CAMPBELL_NAME }
    }
    const { errors } = await validation.onStored(stored, {
      request: requestWithoutOrg,
      storedAnswers: stored
    })
    expect(errors).toEqual({})
  })

  it('Should reject a stored transporter that no longer appears in the list', async () => {
    const stored = {
      transporterType: COMMERCIAL,
      commercialTransporter: {
        id: 'ghost-transport',
        name: 'Ghost Transport Ltd'
      }
    }
    const { errors } = await validation.onStored(stored, {
      request: requestWithoutOrg,
      storedAnswers: stored
    })
    expect(errors).toMatchObject({
      transporter: copy.transporters.errors.transporterNoLongerAvailable
    })
  })
})

describe('#validation for transporters — onStored holding both kinds of transporter', () => {
  it('Should check the transporter the type names, not the other one', async () => {
    const stored = {
      transporterType: PRIVATE,
      commercialTransporter: { id: CAMPBELL_ID, name: CAMPBELL_NAME },
      privateTransporter: { id: 'ghost-transport', name: 'Ghost Transport' }
    }
    const { errors } = await validation.onStored(stored, {
      request: requestWithoutOrg,
      storedAnswers: stored
    })
    expect(errors).toMatchObject({
      transporter: copy.transporters.errors.transporterNoLongerAvailable
    })
  })
})

describe('#validation for transporters — onStored without an id', () => {
  it('Should reject a stored transporter that has no id even when its name is on the list', async () => {
    const stored = {
      transporterType: COMMERCIAL,
      commercialTransporter: { name: CAMPBELL_NAME }
    }
    const { errors } = await validation.onStored(stored, {
      request: requestWithoutOrg,
      storedAnswers: stored
    })
    expect(errors).toMatchObject({
      transporter: copy.transporters.errors.transporterNoLongerAvailable
    })
  })
})
