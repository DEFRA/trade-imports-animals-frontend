export const copy = {
  title: 'Review your notification',
  sections: {
    aboutTheConsignment: '1. About the consignment',
    descriptionOfTheGoods: '2. Description of the goods',
    addresses: '5. Addresses'
  },
  cards: {
    originOfImport: 'Origin of import',
    mainImportReason: 'Main import reason',
    whatAreYouImporting: 'What are you importing?',
    commodityDetails: 'Commodity details',
    consignmentAddresses: 'Consignment addresses'
  },
  rows: {
    countryOfOrigin: 'Country of origin',
    regionCode: 'Region of origin code',
    internalReference: 'Internal reference number',
    mainImportReason: 'Main import reason',
    purpose: 'Purpose in the market',
    destinationCountry: 'Destination country',
    exitDate: 'Exit date',
    portOfExit: 'Port of exit',
    commodityCode: 'Commodity code',
    speciesCommonName: 'Common name',
    species: 'Species'
  },
  identificationDetails: {
    heading: 'Identification details'
  },
  weightInKilograms: (weight, unit) => `${weight} ${unit}`,
  hidden: {
    cards: {
      originOfImport: 'origin of import',
      mainImportReason: 'main import reason',
      whatAreYouImporting: 'what are you importing',
      consignmentAddresses: 'consignment addresses'
    },
    temperature: 'temperature',
    commodity: (title) => `commodity ${title}`,
    totalGrossWeight: (species) => `total gross weight for ${species}`,
    quantity: (species) => `quantity for ${species}`,
    numberOfPackages: (species) => `number of packages for ${species}`,
    identificationDetails: (species) => `identification details for ${species}`
  },
  submit: {
    button: 'Continue'
  },
  errors: {
    cards: {
      originOfImport: 'Complete origin of import',
      mainImportReason: 'Complete main import reason',
      whatAreYouImporting: 'Complete what are you importing?',
      commodityDetails: 'Complete commodity details',
      consignmentAddresses: 'Complete consignment addresses'
    },
    species: {
      noQuantity: (species) => `Enter the quantity for ${species}`,
      noIdentifier: (species) =>
        `Enter at least 1 animal identifier for ${species}`
    }
  }
}
