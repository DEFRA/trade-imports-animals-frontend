export const copy = {
  title: 'Review your notification',
  missing: 'Missing',
  change: 'Change',
  sections: {
    aboutTheConsignment: '1. About the consignment',
    descriptionOfTheGoods: '2. Description of the goods',
    transportAndArrival: '3. Transport and arrival',
    documents: '4. Uploaded documents',
    addresses: '5. Addresses'
  },
  cards: {
    originOfImport: 'Origin of import',
    mainImportReason: 'Main import reason',
    whatAreYouImporting: 'What are you importing?',
    commodityDetails: 'Commodity details',
    additionalDetails: 'Additional details',
    arrivalDetails: 'Arrival details',
    transportDetails: 'Transport details',
    consignmentAddresses: 'Consignment addresses'
  },
  groups: {
    transitCountries: 'Transit countries'
  },
  rows: {
    certifiedFor: 'Certified for',
    portOfEntry: 'Port of entry',
    arrivalDate: 'Arrival date at port of entry',
    meansOfTransport: 'Means of transport to the port of entry',
    transitedCountries: 'Countries that the consignment will travel through',
    transportIdentification: 'Transport identification',
    transportDocumentReference: 'Transport document reference',
    name: 'Name',
    address: 'Address',
    country: 'Country',
    approvalNumber: 'Approval number',
    type: 'Type',
    documentReference: 'Document reference',
    documentType: 'Document type',
    dateOfIssue: 'Date of issue',
    attachment: 'Attachment',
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
  editDetails: 'Edit details',
  documentN: (n) => `Document ${n}`,
  weightInKilograms: (weight, unit) => `${weight} ${unit}`,
  hidden: {
    cards: {
      originOfImport: 'origin of import',
      mainImportReason: 'main import reason',
      whatAreYouImporting: 'what are you importing',
      arrivalDetails: 'arrival details',
      transportDetails: 'transport details',
      consignmentAddresses: 'consignment addresses'
    },
    document: (n) => `document ${n}`,
    rows: {
      transitCountries: 'transit countries'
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
  warningIcon: 'Warning',
  viewHeader: {
    amend: 'Amend this notification',
    dateCreated: (date) => `Date created: ${date}`,
    dateSubmitted: (date) => `Date submitted: ${date}`
  },
  importReferences: {
    heading: 'Import reference numbers',
    warning:
      'You must use the correct reference and code on the customs declaration or your consignment will be delayed.',
    notificationReference: 'Notification reference',
    customsDocumentCode: 'Customs document code'
  },
  errors: {
    prefix: 'Error:',
    cards: {
      originOfImport: 'Complete origin of import',
      mainImportReason: 'Complete main import reason',
      whatAreYouImporting: 'Complete what are you importing?',
      commodityDetails: 'Complete commodity details',
      arrivalDetails: 'Complete arrival details',
      transportDetails: 'Complete transport details',
      consignmentAddresses: 'Complete consignment addresses',
      documents: 'Complete documents'
    },
    species: {
      noQuantity: (species) => `Enter the quantity for ${species}`,
      noIdentifier: (species) =>
        `Enter at least 1 animal identifier for ${species}`
    }
  }
}
