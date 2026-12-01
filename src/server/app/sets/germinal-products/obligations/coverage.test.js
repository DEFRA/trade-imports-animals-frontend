import { describe, expect, it } from 'vitest'
import { carriedOnCopy, givenAgainOnCopy, obligations } from './index.js'

describe('the obligations the germinal pages collect', () => {
  it('names the origin answers, the internal reference, the commodity line with its quantity, packages, weight, donor, dates and identification mark, the temperature, the import reason answers, the system reference number and the five parties', () => {
    expect(obligations.map((obligation) => obligation.name)).toEqual([
      'poApprovedReferenceNumber',
      'countryOfOrigin',
      'countryOfOriginSubdivisionCode',
      'regionOfOriginCodeRequirement',
      'regionOfOriginCode',
      'internalReferenceNumber',
      'commodityLines',
      'commodityCode',
      'speciesLatinName',
      'speciesCommonName',
      'quantity',
      'numberOfPackages',
      'totalGrossWeight',
      'donorNameOrId',
      'collectionDate',
      'productionDate',
      'identificationMark',
      'temperature',
      'reasonForImport',
      'purposeInInternalMarket',
      'destinationCountry',
      'portOfExit',
      'placeOfOrigin',
      'consignor',
      'consignee',
      'importer',
      'placeOfDestination'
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

  it('declares each of the five parties mandatory', () => {
    const partyNames = [
      'placeOfOrigin',
      'consignor',
      'consignee',
      'importer',
      'placeOfDestination'
    ]
    expect(
      obligations
        .filter(({ name }) => partyNames.includes(name))
        .map(({ status }) => status)
    ).toEqual(partyNames.map(() => 'mandatory'))
  })

  it('carries every answer onto a copy and gives none again', () => {
    expect(carriedOnCopy).toEqual(obligations.map(({ name }) => name))
    expect(givenAgainOnCopy).toEqual([])
  })
})
