import { describe, expect, it } from 'vitest'
import { carriedOnCopy, givenAgainOnCopy, obligations } from './index.js'

describe('the obligations the germinal pages collect', () => {
  it('names the origin answers, the internal reference, the commodity line with its answers, the import reason answers, the five parties, the transport and arrival answers, the documents and what the consignment is certified for', () => {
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
      'placeOfDestination',
      'transporterType',
      'commercialTransporter',
      'privateTransporter',
      'meansOfTransport',
      'transportIdentification',
      'transportDocumentReference',
      'transitedCountries',
      'arrivalDateAtPort',
      'portOfEntry',
      'animalsCertifiedFor',
      'documents',
      'accompanyingDocumentType',
      'accompanyingDocumentAttachmentType',
      'accompanyingDocumentReference',
      'accompanyingDocumentDateOfIssue',
      'uploadId',
      'filename'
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

  it('declares what the consignment is certified for mandatory and system-populated', () => {
    expect(
      obligations.find(({ name }) => name === 'animalsCertifiedFor')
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

  it('puts every obligation on exactly one of the two copy lists', () => {
    const names = obligations.map(({ name }) => name)

    expect([...carriedOnCopy, ...givenAgainOnCopy].toSorted()).toEqual(
      names.toSorted()
    )
  })

  it('carries what the consignment is certified for, its temperature and the PO approved reference number onto a copy', () => {
    expect(carriedOnCopy).toEqual(
      expect.arrayContaining([
        'animalsCertifiedFor',
        'temperature',
        'poApprovedReferenceNumber'
      ])
    )
  })

  it('gives the quantity and the documents again on a copy', () => {
    expect(givenAgainOnCopy).toEqual(
      expect.arrayContaining(['quantity', 'documents'])
    )
  })
})
