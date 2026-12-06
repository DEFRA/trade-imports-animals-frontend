export const copy = {
  dateExample: 'Er enghraifft, 27/3/2026',
  notApplicable: 'Amherthnasol',
  notificationActions: {
    copy: {
      text: 'Copïo fel un newydd'
    },
    delete: {
      text: 'Dileu',
      successTitle: "Hysbysiad wedi'i ddileu",
      successBody: "Mae'r hysbysiad wedi cael ei ddileu."
    }
  },
  addressHandshake: {
    addNewAddress: 'Ychwanegu cyfeiriad newydd',
    addedBanner: {
      title: 'Llwyddiant',
      text: (name) =>
        `Mae cyfeiriad ${name} wedi'i ychwanegu at eich llyfr cyfeiriadau`
    },
    errors: {
      notFound:
        "Ni ellid dod o hyd i'r cyfeiriad yn eich llyfr cyfeiriadau. Dewiswch gyfeiriad arall neu ceisiwch ei ychwanegu eto.",
      unavailable:
        "Ni ellid cyrchu'r llyfr cyfeiriadau. Mae eich atebion ar y dudalen hon wedi'u cadw. Rhowch gynnig arall arni ymhen ychydig funudau."
    }
  }
}
