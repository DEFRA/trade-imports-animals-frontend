export const copy = {
  search: {
    title: 'What are you importing?',
    inset:
      'You must submit a separate notification for every single health certificate. You must also submit a notification for goods that do not need an health certificate.',
    searchLabel: 'Search for a commodity',
    searchHint:
      'You can search for semen, ova or embryos, or by common name (for example, cattle), Latin name (Bos taurus) or commodity code (05119985).',
    searchButton: 'Search',
    noResults: 'No results found',
    resultsAvailable: (count) =>
      `${count} result${count === 1 ? '' : 's'} available`,
    selected: {
      heading: (count) => `${count} selected`,
      clearAll: 'Clear all',
      remove: (species, commodity) => `Remove ${species} from ${commodity}`
    },
    addSelection: 'Add selection',
    help: {
      summary: 'Help with commodity codes',
      reference:
        'Commodity codes are internationally recognised reference numbers.',
      describes:
        'A commodity code describes a specific product when importing or exporting goods.',
      lookupPrefix: 'You can look up commodity codes using the',
      lookupLink: 'Trade Tariff tool',
      lookupNewTab: '(opens in a new tab)',
      lookupHref: 'https://www.gov.uk/trade-tariff'
    },
    errors: {
      selectCommodity: 'Select a commodity'
    }
  },
  selectedCommodities: {
    caption: 'Selected commodities',
    commodityCode: 'Commodity code',
    species: 'Species',
    quantity: 'Quantity (unit/pieces)',
    actionsHidden: 'Actions'
  },
  consignmentDetails: {
    title: 'Commodity details',
    addAnother: 'Add another commodity',
    table: {
      remove: 'Remove'
    },
    quantity: {
      label: 'Quantity (unit/pieces)'
    },
    packages: {
      label: 'Number of packages'
    },
    totalGrossWeight: {
      label: 'Total gross weight',
      suffix: 'kg'
    },
    temperature: {
      legend: 'Temperature',
      hint: 'How the products will be stored.',
      options: {
        ambient: 'Ambient',
        chilled: 'Chilled',
        frozen: 'Frozen'
      }
    },
    errors: {
      quantityRequired: 'Enter the quantity',
      quantityWholeNumber: 'Enter a whole number greater than 0',
      quantityAboveMax: 'Quantity must be 1,000 or less',
      packagesWholeNumber:
        'Number of packages must be a whole number greater than 0',
      packagesAboveMax: 'Number of packages must be 2,147,483,647 or fewer',
      totalGrossWeightInvalid: 'Enter a number greater than 0',
      totalGrossWeightAboveMax: 'Total gross weight must be 1,000kg or less',
      totalGrossWeightDecimalPlaces:
        'Total gross weight must have 2 decimal places or fewer'
    }
  },
  identification: {
    title: 'Identification details',
    inset:
      'You must add all identification details before the consignment arrives at the port of entry.',
    addAnother: 'Add another commodity',
    changeAnimalCount: 'Change number of animals',
    summary: {
      change: 'Change'
    },
    formHeading: (species) => `Enter details for ${species}`,
    donorNameOrId: {
      label: 'Donor name/ID'
    },
    collectionDate: {
      label: 'Collection date'
    },
    productionDate: {
      label: 'Production date'
    },
    identificationMark: {
      label: 'Identification number/mark'
    },
    dateHint: 'For example, 27/03/2026',
    errors: {
      donorNameOrIdMaxLength: 'Donor name/ID must be 58 characters or less',
      identificationMarkMaxLength:
        'Identification number/mark must be 58 characters or less',
      collectionDateFormat: 'Enter a collection date in the format DD/MM/YYYY',
      productionDateFormat: 'Enter a production date in the format DD/MM/YYYY',
      collectionDateInvalid: 'Collection date must be a real date',
      productionDateInvalid: 'Production date must be a real date'
    }
  }
}
