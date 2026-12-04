const SELECT_ONE = 'Select one'

export const copy = {
  title: 'Main import reason',
  legend: 'What is the main reason for importing the animals?',
  reasonHints: {
    internalMarket:
      'For consignments intended for sale or use in Great Britain (England, Scotland or Wales).',
    transit:
      'For consignments moving through Great Britain for direct travel to a third country, that will enter Great Britain at one port or airport and leave from a different one within England, Scotland or Wales.'
  },
  purpose: {
    legend: 'Purpose in the internal market',
    hints: {
      'transfer-of-ownership-sale-gift':
        'Any movement of a consignment that has as its aim the sale of or the transfer of ownership of the consignment from one person or entity to another.',
      breeding:
        'Consignments for reproduction. This includes animals and germinal products intended to contribute to the genetic pool of a breeding program, improve livestock quality, or produce offspring.',
      research:
        'Animals and germinal products for use in scientific or medical research.',
      production:
        'Animals and germinal products that are farmed for the production of meat, milk, eggs, wool or any other animal product or by-product.'
    }
  },
  country: {
    label: 'Destination country',
    selectText: SELECT_ONE,
    searchPlaceholder: SELECT_ONE,
    noResults: 'No countries found'
  },
  port: {
    label: 'Port of exit',
    selectText: SELECT_ONE,
    searchPlaceholder: SELECT_ONE,
    noResults: 'No ports found'
  },
  errors: {
    purposeRequired: 'Select a purpose in the internal market',
    countryRequired: 'Select a destination country',
    countryNoLongerAvailable:
      'The saved destination country is no longer available. Select a country from the list.',
    portRequired: 'Select a port of exit',
    portNoLongerAvailable:
      'The saved port of exit is no longer available. Select a port from the list.'
  }
}
