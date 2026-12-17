import { describe, expect, test } from 'vitest'

import { hasLogValue, namedValuesText } from './named-values-text.js'

describe('#hasLogValue', () => {
  test.each([[null], [undefined], [''], [[]]])(
    'Should say %o has no value to log',
    (value) => {
      expect(hasLogValue(value)).toBe(false)
    }
  )

  test.each([[0], [false], ['text'], [['item']], [{}]])(
    'Should say %o has a value to log',
    (value) => {
      expect(hasLogValue(value)).toBe(true)
    }
  )
})

describe('#namedValuesText', () => {
  test('Should write each value as <name> <value>, in order', () => {
    expect(namedValuesText({ partyId: 'consignor', lineIndex: 2 })).toBe(
      'partyId consignor, lineIndex 2'
    )
  })

  test('Should join a list with commas and write an object as JSON', () => {
    expect(
      namedValuesText({
        errorCodes: ['origin', 'port'],
        scan: { uploadId: 'u-1', status: 'rejected' }
      })
    ).toBe(
      'errorCodes origin,port, scan {"uploadId":"u-1","status":"rejected"}'
    )
  })

  test('Should write a list of objects as each item JSON, joined with commas', () => {
    expect(
      namedValuesText({
        scans: [{ uploadId: 'u-1' }, { uploadId: 'u-2' }]
      })
    ).toBe('scans {"uploadId":"u-1"},{"uploadId":"u-2"}')
  })

  test('Should leave out a value that is null, missing, empty text or an empty list', () => {
    expect(
      namedValuesText({
        partyId: null,
        addressId: {}.addressId,
        landing: '',
        errorCodes: [],
        key: 'line-1'
      })
    ).toBe('key line-1')
  })

  test('Should keep a value of 0 or false', () => {
    expect(namedValuesText({ lineIndex: 0, readOnly: false })).toBe(
      'lineIndex 0, readOnly false'
    )
  })

  test('Should write nothing when no value is named', () => {
    expect(namedValuesText({ partyId: null })).toBeUndefined()
    expect(namedValuesText()).toBeUndefined()
  })
})
