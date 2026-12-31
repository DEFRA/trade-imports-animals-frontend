import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import {
  PRIVATE,
  parties
} from '../../../../../../../services/transporters/index.js'
import {
  createTransporter,
  forgetStubTransporters
} from '../../../../../../../services/transporters/stub/index.js'
import { haulierWire } from '../../../../../../../services/transporters/test-support.js'
import { listedTransporters } from './listed-transporters.js'

const ORGANISATION = '5900001'

describe('#listedTransporters', () => {
  beforeEach(forgetStubTransporters)
  afterEach(forgetStubTransporters)

  it('Should list only the shipped transporters when the organisation has added none', async () => {
    expect(await listedTransporters(ORGANISATION)).toEqual(parties())
  })

  it('Should list an added transporter ahead of the shipped ones', async () => {
    await createTransporter(ORGANISATION, haulierWire())

    const [first, ...rest] = await listedTransporters(ORGANISATION)

    expect(first.name).toBe(haulierWire().name)
    expect(first.type).toBe(PRIVATE)
    expect(rest).toEqual(parties())
  })

  it('Should list only the newest record when the organisation has added one name twice', async () => {
    await createTransporter(ORGANISATION, haulierWire())
    const newest = await createTransporter(
      ORGANISATION,
      haulierWire({ addressLine1: '22 Avenue des Fermes' })
    )

    const listed = await listedTransporters(ORGANISATION)

    expect(listed.map((record) => record.id)).toEqual([
      newest.id,
      ...parties().map((record) => record.id)
    ])
  })

  it('Should replace a shipped transporter with an added one of the same name, however it is typed', async () => {
    const shipped = parties().find(
      (record) => record.name === 'Aberdeen Livestock Ltd'
    )
    const added = await createTransporter(
      ORGANISATION,
      haulierWire({ name: '  aberdeen   LIVESTOCK ltd  ' })
    )

    const listed = await listedTransporters(ORGANISATION)

    expect(listed[0].id).toBe(added.id)
    expect(listed.some((record) => record.id === shipped.id)).toBe(false)
    expect(listed).toHaveLength(parties().length)
  })

  it('Should leave out what another organisation added', async () => {
    await createTransporter('5900002', haulierWire())

    expect(await listedTransporters(ORGANISATION)).toEqual(parties())
  })
})
