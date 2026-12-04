import { copy as sharedCopy } from '../../../../../../../../shared/copy.en.js'

export const copy = {
  caption: 'Addresses',
  search: {
    label: 'Search',
    hint: 'Name, address or country',
    button: 'Search'
  },
  errorPrefix: 'Error:',
  noMatches: 'No addresses match your search.',
  selectedAddress: (name) => `Selected address: ${name}`,
  resultsHeading: 'Select an address',
  resultsCount: (shown, total) => `Showing ${shown} out of ${total} results`,
  pagination: {
    previous: 'Previous',
    next: 'Next'
  },
  table: {
    selectHidden: 'Select',
    name: 'Name',
    address: 'Address',
    country: 'Country',
    actionsHidden: 'Actions'
  },
  selectRowPrefix: 'Select',
  view: 'View',
  addNewAddress: sharedCopy.addressHandshake.addNewAddress,
  handshakeErrors: sharedCopy.addressHandshake.errors
}
