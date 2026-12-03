// MACHINE-DRAFT Welsh — not reviewed by a translator. Do not ship user-facing without Welsh Language Standards sign-off.
export const copy = {
  title: 'Adolygu eich hysbysiad',
  sections: {
    aboutTheConsignment: '1. Am y llwyth',
    descriptionOfTheGoods: '2. Disgrifiad o’r nwyddau',
    addresses: '5. Cyfeiriadau'
  },
  cards: {
    originOfImport: 'Tarddiad y mewnforio',
    mainImportReason: 'Prif reswm mewnforio',
    whatAreYouImporting: 'Beth ydych chi’n ei fewnforio?',
    commodityDetails: 'Manylion y nwyddau',
    consignmentAddresses: 'Cyfeiriadau’r llwyth'
  },
  rows: {
    countryOfOrigin: 'Gwlad tarddiad',
    regionCode: 'Cod rhanbarth tarddiad',
    internalReference: 'Cyfeirnod mewnol',
    mainImportReason: 'Prif reswm mewnforio',
    purpose: 'Diben yn y farchnad',
    destinationCountry: 'Gwlad gyrchfan',
    exitDate: 'Dyddiad ymadael',
    portOfExit: 'Porthladd ymadael',
    commodityCode: 'Cod nwyddau',
    speciesCommonName: 'Enw cyffredin',
    species: 'Rhywogaeth'
  },
  identificationDetails: {
    heading: 'Manylion adnabod'
  },
  weightInKilograms: (weight, unit) => `${weight} ${unit}`,
  hidden: {
    cards: {
      originOfImport: 'tarddiad y mewnforio',
      mainImportReason: 'prif reswm mewnforio',
      whatAreYouImporting: 'beth ydych chi’n ei fewnforio',
      consignmentAddresses: 'cyfeiriadau’r llwyth'
    },
    temperature: 'tymheredd',
    commodity: (title) => `nwydd ${title}`,
    totalGrossWeight: (species) => `cyfanswm pwysau gros ar gyfer ${species}`,
    quantity: (species) => `nifer ar gyfer ${species}`,
    numberOfPackages: (species) => `nifer y pecynnau ar gyfer ${species}`,
    identificationDetails: (species) => `manylion adnabod ar gyfer ${species}`
  },
  submit: {
    button: 'Parhau'
  },
  errors: {
    cards: {
      originOfImport: 'Cwblhewch darddiad y mewnforio',
      mainImportReason: 'Cwblhewch y prif reswm mewnforio',
      whatAreYouImporting: 'Cwblhewch beth ydych chi’n ei fewnforio',
      commodityDetails: 'Cwblhewch fanylion y nwyddau',
      consignmentAddresses: 'Cwblhewch gyfeiriadau’r llwyth'
    },
    species: {
      noQuantity: (species) => `Rhowch y nifer ar gyfer ${species}`,
      noIdentifier: (species) =>
        `Rhowch o leiaf 1 dynodwr anifail ar gyfer ${species}`
    }
  }
}
