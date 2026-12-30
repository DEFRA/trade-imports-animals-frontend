import { copy as journeyCopy } from '../../journey-copy/copy/copy.en.js'

const SELECT_A_COUNTRY = 'Select a country'
const PHONE_FORMAT_ERROR =
  'Enter a phone number, like 01632 960 001, 07700 900 982 or +44 808 157 0192'

export const copy = {
  portOfEntry: {
    title: 'Arrival details',
    arrivalDate: {
      label: 'Arrival date at port of entry',
      hint: `The expected date of arrival at the port of entry. ${journeyCopy.dateExample}`
    },
    port: {
      label: 'Port of entry',
      hint: 'Select where the transporter will enter with the consignment. Start typing to search by port or airport name or code.',
      selectText: 'Select a port',
      searchPlaceholder: 'Select a port',
      noResults: 'No ports found'
    },
    means: {
      label: 'Means of transport to the port of entry',
      selectText: 'Select one',
      options: {
        AIRPLANE: 'Air',
        RAILWAY: 'Rail',
        ROAD_VEHICLE: 'Road',
        VESSEL: 'Sea'
      }
    },
    identification: {
      label: 'Transport identification',
      hint: {
        lead: 'Enter one of the following:',
        items: [
          'flight number',
          'train number',
          'road vehicle registration number',
          'vessel name (for ferries, also the road vehicle registration number)'
        ]
      }
    },
    documentReference: {
      label: 'Transport document reference',
      hint: 'Enter the reference number on the air waybill, bill of lading, sea waybill, road consignment note (CMR) or other transport document.'
    },
    errors: {
      arrivalDateInvalid: 'Enter a real arrival date',
      arrivalDateOutOfRange: (earliest, latest) =>
        `Arrival date at port of entry must be between ${earliest} and ${latest}`,
      meansOfTransportRequired:
        'Select a means of transport to the port of entry',
      portNoLongerAvailable:
        'The saved port of entry is no longer available. Select a port from the list.',
      arrivalDateNoLongerInWindow:
        'The saved arrival date is no longer a date you can choose. Enter a new arrival date.',
      identificationMaxLength:
        'Transport identification must be 58 characters or less',
      documentReferenceMaxLength:
        'Transport document reference must be 58 characters or less'
    }
  },
  transitCountries: {
    pageTitle: 'Transit countries',
    title: 'Which countries will the consignment travel through?',
    betweenCountries:
      'Countries the consignment will travel through are countries between the country of origin and the destination country.',
    excludesUk: 'This does not include the United Kingdom.',
    country: {
      label: 'Enter a country',
      hint: 'Enter each country that the consignment will travel through',
      selectText: SELECT_A_COUNTRY,
      searchPlaceholder: 'Search for a country',
      noResults: 'No countries found'
    },
    add: 'Add country',
    table: {
      caption: 'Countries you have added',
      country: 'Country',
      actionsHidden: 'Actions'
    },
    remove: 'Remove',
    removeHidden: (country) => country,
    added: (country) => `${country} added.`,
    removed: (country) => `${country} removed.`,
    limitReached: (max) =>
      `Maximum of ${max} countries reached. Remove a country to add another.`,
    errors: {
      fromList: 'Select countries from the list',
      maxCountries: (max) => `Select up to ${max} countries`,
      chooseCountry: 'Enter a country to add',
      alreadyAdded: (country) => `You have already added ${country}`,
      someNoLongerAvailable:
        'Some of your saved transit countries are no longer available. Review the list before you continue.'
    }
  },
  transporters: {
    title: 'Transporter details',
    intro:
      'This is the person or company responsible for transporting the consignment.',
    resultsHeading: 'Select a transporter',
    selectedInList: (name) => `Selected transporter: ${name}`,
    selected: {
      heading: 'Selected transporter',
      approvalNumber: (approvalNumber) => `Approval number: ${approvalNumber}`,
      change: 'Change',
      remove: 'Remove',
      hiddenSuffix: 'transporter'
    },
    guidance: {
      authorisationLead:
        'Your transporter must hold a valid transporter authorisation, issued by DAERA or APHA in the UK if they are:',
      authorisationConditions: [
        'transporting any live vertebrate animals in, to, from or through Great Britain (GB)',
        'travelling on journeys of over 65 km',
        'transporting as part of an economic (commercial) activity'
      ],
      linkText:
        'Find out how to transport animals in connection with an economic activity (opens in a new tab)',
      linkHref:
        'https://www.gov.uk/guidance/animal-welfare-in-transport#transporting-animals-in-connection-with-an-economic-activity',
      daeraValid: 'Documents issued by DAERA are valid for use in GB.',
      euNotValid:
        'Documents issued in any EU member state are not valid for use in GB.'
    },
    types: {
      Commercial: 'Commercial',
      Private: 'Private'
    },
    statuses: {
      Approved: 'Approved',
      New: 'New'
    },
    table: {
      selectHidden: 'Select',
      name: 'Name',
      address: 'Address',
      approvalNumber: 'Approval number',
      type: 'Type',
      status: 'Status',
      actionHidden: 'Action'
    },
    selectRowPrefix: 'Select',
    viewDetails: 'View details',
    search: {
      label: 'Search',
      hint: 'Name, address or approval number',
      button: 'Search'
    },
    noMatches: 'No transporters match your search.',
    resultsCount: (shown, total) => `Showing ${shown} out of ${total} results`,
    pagination: {
      previous: 'Previous',
      next: 'Next'
    },
    add: 'Add a transporter',
    addedBanner: {
      title: 'Success',
      text: (name) => `${name} transporter added`
    },
    errors: {
      transporterRequired: 'Select a transporter from the list',
      transporterNoLongerAvailable:
        'Select a transporter from the list. The one you chose is no longer available.'
    }
  },
  transporterAdd: {
    title: 'Choose a transporter type',
    warning:
      'Check the transporter list before adding new transporters to avoid duplicates.',
    continueButton: 'Continue',
    options: {
      Private: {
        text: 'Private transporter'
      },
      Commercial: {
        text: 'Commercial',
        hint: 'This can only be a commercial transporter from Northern Ireland.'
      }
    },
    errors: {
      transporterTypeRequired: 'Select a transporter type'
    }
  },
  commercialTransporterDetails: {
    title: 'Add a commercial transporter',
    guidanceBannerTitle: 'Important',
    guidanceTitle: 'Help with transporter authorisation',
    contactHeading: 'Enter contact details',
    cancelAndReturnToDashboard: 'Cancel and return to dashboard',
    fields: {
      approvalNumber: 'Transporter authorisation number',
      nameOrOrganisationName: 'Name or organisation name',
      addressLine1: 'Address line 1',
      addressLine2: 'Address line 2 (optional)',
      townOrCity: 'Town or city',
      county: 'County (optional)',
      postcode: 'Postcode or Zip code',
      country: 'Country',
      email: 'Email address',
      phone: 'Phone number'
    },
    phoneHint: 'For international numbers include the country code',
    country: 'Northern Ireland',
    errors: {
      approvalNumberRequired: 'Enter a transporter authorisation number',
      nameRequired: 'Enter a name or organisation name',
      addressLine1Required: 'Enter address line 1',
      townOrCityRequired: 'Enter a town or city',
      postcodeRequired: 'Enter a postcode or Zip code',
      emailRequired: 'Enter an email address',
      phoneRequired: 'Enter a phone number',
      approvalNumberMaxLength:
        'Transporter authorisation number must be 255 characters or less',
      nameMaxLength: 'Name or organisation name must be 255 characters or less',
      addressLine1MaxLength: 'Address line 1 must be 255 characters or less',
      addressLine2MaxLength: 'Address line 2 must be 255 characters or less',
      townOrCityMaxLength: 'Town or city must be 100 characters or less',
      countyMaxLength: 'County must be 100 characters or less',
      postcodeMaxLength: 'Postcode or Zip code must be 12 characters or less',
      emailMaxLength: 'Email address must be 254 characters or less',
      phoneMaxLength: 'Phone number must be 20 characters or fewer',
      phoneFormat: PHONE_FORMAT_ERROR,
      countryFixed:
        'A commercial transporter you add must be in Northern Ireland'
    }
  },
  privateTransporterDetails: {
    title: 'Add a private transporter',
    contactHeading: 'Enter contact details',
    cancelAndReturnToDashboard: 'Cancel and return to dashboard',
    fields: {
      nameOrOrganisationName: 'Name or organisation name',
      addressLine1: 'Address line 1',
      addressLine2: 'Address line 2 (optional)',
      townOrCity: 'Town or city',
      county: 'County (optional)',
      postcode: 'Postcode or Zip code',
      country: 'Country',
      email: 'Email address',
      phone: 'Phone number'
    },
    phoneHint: 'For international numbers include the country code',
    errors: {
      nameRequired: 'Enter a name or organisation name',
      addressLine1Required: 'Enter address line 1',
      townOrCityRequired: 'Enter a town or city',
      postcodeRequired: 'Enter a postcode or Zip code',
      countryRequired: SELECT_A_COUNTRY,
      phoneRequired: 'Enter a phone number',
      emailRequired: 'Enter an email address',
      nameMaxLength: 'Name or organisation name must be 255 characters or less',
      addressLine1MaxLength: 'Address line 1 must be 255 characters or less',
      addressLine2MaxLength: 'Address line 2 must be 255 characters or less',
      townOrCityMaxLength: 'Town or city must be 100 characters or less',
      countyMaxLength: 'County must be 100 characters or less',
      postcodeMaxLength: 'Postcode or Zip code must be 12 characters or less',
      countryFromList: 'Select a country from the list',
      countryNoLongerAvailable:
        'The saved country is no longer available. Select a country from the list.',
      phoneMaxLength: 'Phone number must be 20 characters or fewer',
      phoneFormat: PHONE_FORMAT_ERROR,
      emailMaxLength: 'Email address must be 254 characters or less'
    }
  }
}
