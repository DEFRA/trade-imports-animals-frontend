import { describe, expect, it } from 'vitest'
import { carriedOnCopy, givenAgainOnCopy, obligations } from './index.js'

describe('the obligations the germinal pages collect', () => {
  it('names the four origin answers, the internal reference and the system reference number', () => {
    expect(obligations.map((obligation) => obligation.name)).toEqual([
      'poApprovedReferenceNumber',
      'countryOfOrigin',
      'countryOfOriginSubdivisionCode',
      'regionOfOriginCodeRequirement',
      'regionOfOriginCode',
      'internalReferenceNumber'
    ])
  })

  it('gives each a distinct id', () => {
    expect(new Set(obligations.map(({ id }) => id)).size).toBe(
      obligations.length
    )
  })

  it('declares the system reference number mandatory and system-populated', () => {
    expect(
      obligations.find(({ name }) => name === 'poApprovedReferenceNumber')
    ).toMatchObject({ status: 'mandatory', system: true })
  })

  it('carries every answer onto a copy and gives none again', () => {
    expect(carriedOnCopy).toEqual(obligations.map(({ name }) => name))
    expect(givenAgainOnCopy).toEqual([])
  })
})
