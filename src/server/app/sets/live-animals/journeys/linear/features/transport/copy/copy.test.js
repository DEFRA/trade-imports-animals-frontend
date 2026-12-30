import { copy as journeyCy } from '../../journey-copy/copy/copy.cy.js'
import { copy as journeyEn } from '../../journey-copy/copy/copy.en.js'
import { SET_ID } from '../../../../../set.js'
import { describe, expect, test } from 'vitest'

import {
  driveHandler,
  useStubbedJourney
} from '../../../../../../../engine/test-support.js'
import { itHoldsCopyAtEveryLeaf } from '../../../../../../../engine/copy-test-support.js'
import { dispatchPages } from '../../index.js'
import { transitAppliesSeed } from '../test-support.js'

import * as portOfEntry from '../port-of-entry/port-of-entry.controller.js'
import * as transitCountries from '../transit-countries/transit-countries.controller.js'
import * as transporters from '../transporters/transporters.controller.js'
import { copy } from './copy.en.js'
import { copy as copyCy } from './copy.cy.js'

describe('transport copy module', () => {
  itHoldsCopyAtEveryLeaf(copy, copyCy, ['sample', 'sample'])

  test('Should interpolate transitCountries.errors.maxCountries', () => {
    expect(copy.transitCountries.errors.maxCountries(12)).toBe(
      'Select up to 12 countries'
    )
  })

  test('Should interpolate transitCountries.limitReached with the cap', () => {
    expect(copy.transitCountries.limitReached(12)).toBe(
      'Maximum of 12 countries reached. Remove a country to add another.'
    )
  })

  test.each([
    {
      language: 'English',
      bundle: copy,
      counted: 'Showing 8 out of 23 results',
      selectedInList: 'Selected transporter: Astra',
      previous: 'Previous',
      next: 'Next'
    },
    {
      language: 'Welsh',
      bundle: copyCy,
      counted: 'Yn dangos 8 allan o 23 canlyniad',
      selectedInList: 'Cludwr a ddewiswyd: Astra',
      previous: 'Blaenorol',
      next: 'Nesaf'
    }
  ])(
    'Should word the transporter results count, the selected-in-the-list line and the paging links in $language',
    ({ bundle, counted, selectedInList, previous, next }) => {
      expect(bundle.transporters.resultsCount(8, 23)).toBe(counted)
      expect(bundle.transporters.selectedInList('Astra')).toBe(selectedInList)
      expect(bundle.transporters.pagination).toEqual({ previous, next })
    }
  )

  test('Should interpolate transitCountries.added, removed and alreadyAdded with the country', () => {
    expect(copy.transitCountries.added('France')).toBe('France added.')
    expect(copy.transitCountries.removed('France')).toBe('France removed.')
    expect(copy.transitCountries.errors.alreadyAdded('France')).toBe(
      'You have already added France'
    )
  })

  test.each([
    {
      language: 'English',
      bundle: copy,
      expected:
        'The expected date of arrival at the port of entry. For example, 27/3/2026'
    },
    {
      language: 'Welsh',
      bundle: copyCy,
      expected:
        'Y dyddiad cyrraedd disgwyliedig yn y porthladd mynediad. Er enghraifft, 27/3/2026'
    }
  ])(
    'Should word the arrival date hint exactly in $language',
    ({ bundle, expected }) => {
      expect(bundle.portOfEntry.arrivalDate.hint).toBe(expected)
    }
  )

  test.each([
    {
      language: 'English',
      bundle: copy,
      expected:
        'Select where the transporter will enter with the consignment. Start typing to search by port or airport name or code.'
    },
    {
      language: 'Welsh',
      bundle: copyCy,
      expected:
        'Dewiswch ble bydd y cludwr yn dod i mewn gyda’r llwyth. Dechreuwch deipio i chwilio yn ôl enw neu god y porthladd neu’r maes awyr.'
    }
  ])(
    'Should word the port hint exactly in $language',
    ({ bundle, expected }) => {
      expect(bundle.portOfEntry.port.hint).toBe(expected)
    }
  )

  test.each([
    { language: 'English', bundle: copy, expected: 'Select a port' },
    { language: 'Welsh', bundle: copyCy, expected: 'Dewiswch borthladd' }
  ])(
    'Should word the port select text and search placeholder exactly in $language',
    ({ bundle, expected }) => {
      expect({
        selectText: bundle.portOfEntry.port.selectText,
        searchPlaceholder: bundle.portOfEntry.port.searchPlaceholder
      }).toEqual({ selectText: expected, searchPlaceholder: expected })
    }
  )

  test.each([
    {
      language: 'English',
      bundle: copy,
      expected: {
        selectText: 'Select a country',
        searchPlaceholder: 'Search for a country'
      }
    },
    {
      language: 'Welsh',
      bundle: copyCy,
      expected: {
        selectText: 'Dewiswch wlad',
        searchPlaceholder: 'Chwiliwch am wlad'
      }
    }
  ])(
    'Should word the transit countries select text and search placeholder exactly in $language',
    ({ bundle, expected }) => {
      expect({
        selectText: bundle.transitCountries.country.selectText,
        searchPlaceholder: bundle.transitCountries.country.searchPlaceholder
      }).toEqual(expected)
    }
  )

  test.each([
    {
      language: 'English',
      bundle: copy,
      expected: {
        AIRPLANE: 'Air',
        RAILWAY: 'Rail',
        ROAD_VEHICLE: 'Road',
        VESSEL: 'Sea'
      }
    },
    {
      language: 'Welsh',
      bundle: copyCy,
      expected: {
        AIRPLANE: 'Awyr',
        RAILWAY: 'Rheilffordd',
        ROAD_VEHICLE: 'Ffordd',
        VESSEL: 'Môr'
      }
    }
  ])(
    'Should label the means of transport options exactly in $language',
    ({ bundle, expected }) => {
      expect(bundle.portOfEntry.means.options).toEqual(expected)
    }
  )

  test.each([
    {
      language: 'English',
      bundle: copy,
      expected: 'Enter one of the following:'
    },
    {
      language: 'Welsh',
      bundle: copyCy,
      expected: 'Rhowch un o’r canlynol:'
    }
  ])(
    'Should word the identification lead-in exactly in $language',
    ({ bundle, expected }) => {
      expect(bundle.portOfEntry.identification.hint.lead).toBe(expected)
    }
  )

  test.each([
    {
      language: 'English',
      bundle: copy,
      expected: 'Select a means of transport to the port of entry'
    },
    {
      language: 'Welsh',
      bundle: copyCy,
      expected: 'Dewiswch gyfrwng cludo i’r porthladd mynediad'
    }
  ])(
    'Should word the means of transport required error exactly in $language',
    ({ bundle, expected }) => {
      expect(bundle.portOfEntry.errors.meansOfTransportRequired).toBe(expected)
    }
  )

  test('Should end the arrival date hint with the shared date example in both languages', () => {
    expect(
      copy.portOfEntry.arrivalDate.hint.endsWith(journeyEn.dateExample)
    ).toBe(true)
    expect(
      copyCy.portOfEntry.arrivalDate.hint.endsWith(journeyCy.dateExample)
    ).toBe(true)
  })

  test('Should interpolate portOfEntry.errors.arrivalDateOutOfRange', () => {
    expect(
      copy.portOfEntry.errors.arrivalDateOutOfRange('5/8/2026', '12/2/2027')
    ).toBe(
      'Arrival date at port of entry must be between 5/8/2026 and 12/2/2027'
    )
  })
})

describe('transport copy module — transporter pages', () => {
  test('Should word the transporter list column heads, row select prefix and view details link in English and Welsh', () => {
    expect(copy.transporters.table).toEqual({
      selectHidden: 'Select',
      name: 'Name',
      address: 'Address',
      approvalNumber: 'Approval number',
      type: 'Type',
      status: 'Status',
      actionHidden: 'Action'
    })
    expect(copyCy.transporters.table).toEqual({
      selectHidden: 'Dewis',
      name: 'Enw',
      address: 'Cyfeiriad',
      approvalNumber: 'Rhif cymeradwyo',
      type: 'Math',
      status: 'Statws',
      actionHidden: 'Gweithred'
    })
    expect(copy.transporters.selectRowPrefix).toBe('Select')
    expect(copyCy.transporters.selectRowPrefix).toBe('Dewis')
    expect(copy.transporters.viewDetails).toBe('View details')
    expect(copyCy.transporters.viewDetails).toBe('Gweld manylion')
  })

  test('Should word the transporter list heading in both languages', () => {
    expect(copy.transporters.resultsHeading).toBe('Select a transporter')
    expect(copyCy.transporters.resultsHeading).toBe('Dewiswch gludwr')
  })

  test('Should name both approval statuses in both languages', () => {
    expect(copy.transporters.statuses).toEqual({
      Approved: 'Approved',
      New: 'New'
    })
    expect(copyCy.transporters.statuses).toEqual({
      Approved: 'Cymeradwywyd',
      New: 'Newydd'
    })
  })

  test('Should name the three facts the transporter search matches, in both languages', () => {
    expect(copy.transporters.search).toEqual({
      label: 'Search',
      hint: 'Name, address or approval number',
      button: 'Search'
    })
    expect(copyCy.transporters.search).toEqual({
      label: 'Chwilio',
      hint: 'Enw, cyfeiriad neu rif cymeradwyo',
      button: 'Chwilio'
    })
    expect(copy.transporters.noMatches).toBe(
      'No transporters match your search.'
    )
    expect(copyCy.transporters.noMatches).toBe(
      'Nid oes unrhyw gludwyr yn cyfateb i’ch chwiliad.'
    )
  })

  test('Should head the type question with the choice, warn against duplicates and leave the private option unhinted', () => {
    expect(copy.transporterAdd.title).toBe('Choose a transporter type')
    expect(copy.transporterAdd.warning).toBe(
      'Check the transporter list before adding new transporters to avoid duplicates.'
    )
    for (const deck of [copy, copyCy]) {
      expect(Object.keys(deck.transporterAdd)).toEqual([
        'title',
        'warning',
        'continueButton',
        'options',
        'errors'
      ])
    }
    expect(copy.transporterAdd.options.Private).toEqual({
      text: 'Private transporter'
    })
    expect(copy.transporterAdd.options.Commercial.hint).toBe(
      'This can only be a commercial transporter from Northern Ireland.'
    )
  })

  test('Should label the type question’s one button Continue', () => {
    expect(copy.transporterAdd.continueButton).toBe('Continue')
    expect(copyCy.transporterAdd.continueButton).toBe('Parhau')
  })

  test('Should word the transporter type required error in both languages', () => {
    expect(copy.transporterAdd.errors.transporterTypeRequired).toBe(
      'Select a transporter type'
    )
    expect(copyCy.transporterAdd.errors.transporterTypeRequired).toBe(
      'Rhaid dewis math o gludwr'
    )
  })
})

describe('transport copy module — transporter add forms', () => {
  test('Should head the private form as an addition, Welsh carrying no indefinite article', () => {
    expect(copy.privateTransporterDetails.title).toBe(
      'Add a private transporter'
    )
    expect(copyCy.privateTransporterDetails.title).toBe(
      'Ychwanegu cludwr preifat'
    )
  })

  test('Should head the private form’s contact details in both languages', () => {
    expect(copy.privateTransporterDetails.contactHeading).toBe(
      'Enter contact details'
    )
    expect(copyCy.privateTransporterDetails.contactHeading).toBe(
      'Rhowch fanylion cyswllt'
    )
  })

  test('Should ask the private form for a phone number and hint the country code', () => {
    expect(copy.privateTransporterDetails.fields.phone).toBe('Phone number')
    expect(copy.privateTransporterDetails.phoneHint).toBe(
      'For international numbers include the country code'
    )
    expect(copy.privateTransporterDetails.errors.phoneRequired).toBe(
      'Enter a phone number'
    )
    expect(copy.privateTransporterDetails.errors.phoneMaxLength).toBe(
      'Phone number must be 20 characters or fewer'
    )
  })

  test.each([['commercialTransporterDetails'], ['privateTransporterDetails']])(
    'Should word the %s phone length error as the edit address details page does',
    (form) => {
      expect(copy[form].errors.phoneMaxLength).toBe(
        'Phone number must be 20 characters or fewer'
      )
      expect(copyCy[form].errors.phoneMaxLength).toBe(
        'Rhaid i’r rhif ffôn fod yn 20 nod neu lai'
      )
    }
  )

  test('Should label the private form’s postcode field and name it the same way in both its errors', () => {
    expect(copy.privateTransporterDetails.fields.postcode).toBe(
      'Postcode or Zip code'
    )
    expect(copy.privateTransporterDetails.errors.postcodeRequired).toBe(
      'Enter a postcode or Zip code'
    )
    expect(copy.privateTransporterDetails.errors.postcodeMaxLength).toBe(
      'Postcode or Zip code must be 12 characters or less'
    )
  })

  test('Should head the commercial form as an addition and fix its country', () => {
    expect(copy.commercialTransporterDetails.title).toBe(
      'Add a commercial transporter'
    )
    expect(copyCy.commercialTransporterDetails.title).toBe(
      'Ychwanegu cludwr masnachol'
    )
    expect(copy.commercialTransporterDetails.fields.approvalNumber).toBe(
      'Transporter authorisation number'
    )
    expect(copy.commercialTransporterDetails.country).toBe('Northern Ireland')
    expect(copyCy.commercialTransporterDetails.country).toBe('Gogledd Iwerddon')
  })

  test('Should word the blank commercial authorisation number error with the indefinite article', () => {
    expect(
      copy.commercialTransporterDetails.errors.approvalNumberRequired
    ).toBe('Enter a transporter authorisation number')
  })

  test('Should name the 255-character limit in the commercial authorisation number error, in both languages', () => {
    expect(
      copy.commercialTransporterDetails.errors.approvalNumberMaxLength
    ).toBe('Transporter authorisation number must be 255 characters or less')
    expect(
      copyCy.commercialTransporterDetails.errors.approvalNumberMaxLength
    ).toBe('Rhaid i rif awdurdodiad y cludwr fod yn 255 nod neu lai')
  })

  test('Should title the commercial form’s guidance banner "Important" and head its content with the authorisation guidance, in both languages', () => {
    expect(copy.commercialTransporterDetails.guidanceBannerTitle).toBe(
      'Important'
    )
    expect(copyCy.commercialTransporterDetails.guidanceBannerTitle).toBe(
      'Pwysig'
    )
    expect(copy.commercialTransporterDetails.guidanceTitle).toBe(
      'Help with transporter authorisation'
    )
    expect(copyCy.commercialTransporterDetails.guidanceTitle).toBe(
      'Help gydag awdurdodiad cludwr'
    )
    expect(copy.commercialTransporterDetails.contactHeading).toBe(
      'Enter contact details'
    )
    expect(copy.commercialTransporterDetails.phoneHint).toBe(
      'For international numbers include the country code'
    )
  })

  test('Should word the two add forms’ postcode field and both its messages identically, in each language', () => {
    expect(copy.commercialTransporterDetails.fields.postcode).toBe(
      copy.privateTransporterDetails.fields.postcode
    )
    expect(copy.commercialTransporterDetails.errors.postcodeRequired).toBe(
      copy.privateTransporterDetails.errors.postcodeRequired
    )
    expect(copy.commercialTransporterDetails.errors.postcodeMaxLength).toBe(
      copy.privateTransporterDetails.errors.postcodeMaxLength
    )
    expect(copyCy.commercialTransporterDetails.fields.postcode).toBe(
      copyCy.privateTransporterDetails.fields.postcode
    )
    expect(copyCy.commercialTransporterDetails.errors.postcodeRequired).toBe(
      copyCy.privateTransporterDetails.errors.postcodeRequired
    )
    expect(copyCy.commercialTransporterDetails.errors.postcodeMaxLength).toBe(
      copyCy.privateTransporterDetails.errors.postcodeMaxLength
    )
  })

  test('Should label both add forms’ cancel control the same way in each language', () => {
    expect(copy.privateTransporterDetails.cancelAndReturnToDashboard).toBe(
      'Cancel and return to dashboard'
    )
    expect(copy.commercialTransporterDetails.cancelAndReturnToDashboard).toBe(
      copy.privateTransporterDetails.cancelAndReturnToDashboard
    )
    expect(copyCy.privateTransporterDetails.cancelAndReturnToDashboard).toBe(
      copyCy.commercialTransporterDetails.cancelAndReturnToDashboard
    )
  })

  test('Should title the added-transporter banner "Success" and word its text from an already-cased name, in both languages', () => {
    expect(copy.transporters.addedBanner.title).toBe('Success')
    expect(copy.transporters.addedBanner.text('Hill haulage')).toBe(
      'Hill haulage transporter added'
    )
    expect(copyCy.transporters.addedBanner.title).toBe('Llwyddiant')
    expect(copyCy.transporters.addedBanner.text('Hill haulage')).toBe(
      'Mae’r cludwr Hill haulage wedi’i ychwanegu'
    )
  })

  test('Should link the same guidance section in Welsh as in English', () => {
    expect(copyCy.transporters.guidance.linkHref).toBe(
      copy.transporters.guidance.linkHref
    )
  })

  test('Should carry the Welsh transporters.guidance.euNotValid sentence', () => {
    expect(copyCy.transporters.guidance.euNotValid).toBe(
      'Nid yw dogfennau a roddwyd mewn unrhyw aelod-wladwriaeth yr UE yn ddilys i’w defnyddio yn GB.'
    )
  })
})

describe('GET /port-of-entry', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  test('Should supply the page copy namespace and the shared chrome copy', async () => {
    const get = portOfEntry.routes.find(
      (route) => route.method === 'GET'
    ).handler
    const result = await driveHandler(get)
    expect(result.view.context.copy).toBe(copy.portOfEntry)
    expect(result.view.context.pageTitle).toBe(copy.portOfEntry.title)
    expect(result.view.context.sharedCopy.saveActions.saveAndContinue).toBe(
      'Save and continue'
    )
    expect(result.view.context.portItems[0].text).toBe(
      copy.portOfEntry.port.selectText
    )
    expect(result.view.context.meansItems[0].text).toBe(
      copy.portOfEntry.means.selectText
    )
    expect(result.view.context.arrivalDate.label.text).toBe(
      copy.portOfEntry.arrivalDate.label
    )
    expect(result.view.context.arrivalDate.hint.text).toBe(
      copy.portOfEntry.arrivalDate.hint
    )
  })
})

describe('GET /transit-countries', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  test('Should supply the short task name as the browser title and keep the question as the heading', async () => {
    const get = transitCountries.routes.find(
      (route) => route.method === 'GET'
    ).handler
    const result = await driveHandler(get, { seed: transitAppliesSeed })
    expect(result.view.context.pageTitle).toBe('Transit countries')
    expect(result.view.context.copy.title).toBe(copy.transitCountries.title)
  })
})

describe('GET /transporters', () => {
  useStubbedJourney(SET_ID, dispatchPages)

  test('Should carry the transporter-authorisation guidance in the view model', async () => {
    const get = transporters.routes.find(
      (route) => route.method === 'GET'
    ).handler
    const result = await driveHandler(get)
    const guidance = result.view.context.copy.guidance

    expect(guidance.authorisationLead).toBe(
      copy.transporters.guidance.authorisationLead
    )
    expect(guidance.authorisationConditions).toContain(
      'travelling on journeys of over 65 km'
    )
    expect(guidance.linkText).toBe(
      'Find out how to transport animals in connection with an economic activity (opens in a new tab)'
    )
    expect(guidance.linkHref).toBe(
      'https://www.gov.uk/guidance/animal-welfare-in-transport#transporting-animals-in-connection-with-an-economic-activity'
    )
    expect(guidance.daeraValid).toBe(
      'Documents issued by DAERA are valid for use in GB.'
    )
    expect(guidance.euNotValid).toBe(
      'Documents issued in any EU member state are not valid for use in GB.'
    )
  })
})
