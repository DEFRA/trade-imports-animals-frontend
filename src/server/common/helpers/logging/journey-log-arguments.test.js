import { describe, expect, it } from 'vitest'

import { journeyLogArguments } from './journey-log-arguments.js'

describe('#journeyLogArguments', () => {
  it('Should put the journey id and reason on the event, the organisation in the tenant id and the other values in the tenant message, under the message unchanged', () => {
    expect(
      journeyLogArguments(
        {
          journeyId: 'j-1',
          reason: 'stale',
          organisationId: 'org-1',
          status: 'draft',
          index: 2
        },
        'Refused'
      )
    ).toEqual([
      {
        event: { reference: 'j-1', reason: 'stale' },
        tenant: { id: 'org-1', message: 'status draft, index 2' }
      },
      'Refused'
    ])
  })

  it('Should write no tenant when the line has no organisation and no other value', () => {
    const [fields] = journeyLogArguments({ journeyId: 'j-1' }, 'Done')

    expect(fields).toStrictEqual({ event: { reference: 'j-1' } })
  })

  it('Should carry the error and its status code', () => {
    const err = Object.assign(new Error('boom'), { status: 502 })

    const [fields] = journeyLogArguments({ journeyId: 'j-1', err }, 'Failed')

    expect(fields).toEqual({
      err,
      http: { response: { status_code: 502 } },
      event: { reference: 'j-1' }
    })
  })
})
