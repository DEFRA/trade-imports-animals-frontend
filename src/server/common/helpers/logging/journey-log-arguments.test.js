import { describe, expect, it } from 'vitest'

import { journeyLogArguments } from './journey-log-arguments.js'

describe('#journeyLogArguments', () => {
  it('Should put the journey id and reason on the event and name the other values in the message', () => {
    expect(
      journeyLogArguments(
        { journeyId: 'j-1', reason: 'stale', status: 'draft' },
        'Refused'
      )
    ).toEqual([
      { event: { reference: 'j-1', reason: 'stale' } },
      'Refused for status draft'
    ])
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

  it('Should add the extra fields beside the event', () => {
    const [fields] = journeyLogArguments({ journeyId: 'j-1' }, 'Done', {
      'cdp-uploader': { uploadId: 'u-1' }
    })

    expect(fields).toEqual({
      event: { reference: 'j-1' },
      'cdp-uploader': { uploadId: 'u-1' }
    })
  })
})
