import { describe, expect, it } from 'vitest'

import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { copy } from './copy.en.js'
import { copy as copyCy } from './copy.cy.js'

describe('germinal transport #copy', () => {
  itHoldsCopyAtEveryLeaf(copy, copyCy, ['sample', 'sample'])

  it('Should name the means of transport the arrival details page offers, in the order the page lists them', () => {
    expect(Object.values(copy.portOfEntry.means.options)).toEqual([
      'Air',
      'Rail',
      'Road',
      'Sea'
    ])
  })

  it('Should head the transit countries page with its question and ask for one country at a time', () => {
    expect(copy.transitCountries.title).toBe(
      'Which countries will the consignment travel through?'
    )
    expect(copy.transitCountries.pageTitle).toBe('Transit countries')
    expect(copy.transitCountries.limitReached(12)).toBe(
      'Maximum of 12 countries reached. Remove a country to add another.'
    )
    expect(copy.transitCountries.errors.maxCountries(12)).toBe(
      'Select up to 12 countries'
    )
  })

  it('Should word the transporter pages in English and Welsh', () => {
    expect(copy.transporters.title).toBe('Transporter details')
    expect(copyCy.transporters.title).not.toBe(copy.transporters.title)
    expect(copy.transporterAdd.title).toBe('Choose a transporter type')
    expect(copy.commercialTransporterDetails.title).toBe(
      'Add a commercial transporter'
    )
    expect(copy.privateTransporterDetails.title).toBe(
      'Add a private transporter'
    )
  })

  it.each([['commercialTransporterDetails'], ['privateTransporterDetails']])(
    'Should word the %s phone errors as the edit address details page does, in both languages',
    (form) => {
      expect(copy[form].errors.phoneMaxLength).toBe(
        'Phone number must be 20 characters or fewer'
      )
      expect(copyCy[form].errors.phoneMaxLength).toBe(
        'Rhaid i’r rhif ffôn fod yn 20 nod neu lai'
      )
      expect(copy[form].errors.phoneFormat).toBe(
        'Enter a phone number, like 01632 960 001, 07700 900 982 or +44 808 157 0192'
      )
    }
  )

  it('Should name the 255-character limit in the commercial authorisation number error, in both languages', () => {
    expect(
      copy.commercialTransporterDetails.errors.approvalNumberMaxLength
    ).toBe('Transporter authorisation number must be 255 characters or less')
    expect(
      copyCy.commercialTransporterDetails.errors.approvalNumberMaxLength
    ).toBe('Rhaid i rif awdurdodiad y cludwr fod yn 255 nod neu lai')
  })
})
