export const copy = {
  dateExample: 'For example, 27/3/2026',
  notApplicable: 'Not applicable',
  notificationActions: {
    copy: {
      text: 'Copy as new'
    },
    delete: {
      text: 'Delete',
      successTitle: 'Notification deleted',
      successBody: 'The notification has been deleted.'
    }
  },
  addressHandshake: {
    addNewAddress: 'Add a new address',
    addedBanner: {
      title: 'Success',
      text: (name) => `${name} address added to your address book`
    },
    errors: {
      notFound:
        'The address could not be found in your address book. Select another address or try adding it again.',
      unavailable:
        'The address book could not be reached. Your answers on this page have been saved. Try again in a few minutes.'
    }
  }
}
