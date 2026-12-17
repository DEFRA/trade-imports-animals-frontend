import { describe, expect, test } from 'vitest'

import { cdpCheckedRecordingLogger } from '../../test-helpers/ecs-log-lines.js'
import {
  recordRequestLogFields,
  requestLogFieldsOf
} from './request-log-fields.js'

describe('#requestLogFields', () => {
  test('Should give back the fields recorded for a logger', () => {
    const logger = cdpCheckedRecordingLogger().child({})
    const fields = { url: { path: '/page' } }
    recordRequestLogFields(logger, fields)

    expect(requestLogFieldsOf(logger)).toBe(fields)
  })

  test('Should give no fields for a logger nothing was recorded for', () => {
    expect(requestLogFieldsOf({})).toEqual({})
  })

  test('Should keep each logger its own fields', () => {
    const first = cdpCheckedRecordingLogger().child({})
    const second = cdpCheckedRecordingLogger().child({})
    recordRequestLogFields(first, { url: { path: '/first' } })
    recordRequestLogFields(second, { url: { path: '/second' } })

    expect(requestLogFieldsOf(first)).toEqual({ url: { path: '/first' } })
    expect(requestLogFieldsOf(second)).toEqual({ url: { path: '/second' } })
  })
})
