import { copy as sharedCopy } from '../../../../../../../shared/copy.en.js'
import { withThousandsSeparators } from './thousands-separators.js'

const plural = (count, noun) => `${count} ${noun}${count === 1 ? '' : 's'}`

export const copy = {
  search: {
    title: 'What are you importing?',
    inset:
      'You must submit a separate notification for every single ITAHC. You must also submit a notification for goods that do not need an ITAHC.',
    searchLabel: 'Search for a commodity',
    searchHint:
      'You can search by common name (for example, cattle), commodity code (0102), or Latin name (Bos taurus).',
    searchButton: 'Search',
    noResults: 'No results found',
    resultsAvailable: (count) => `${plural(count, 'result')} available`,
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
    numberOfAnimals: 'Number of animals',
    actionsHidden: 'Actions'
  },
  consignmentDetails: {
    title: 'Commodity details',
    addAnother: 'Add another commodity',
    table: {
      remove: 'Remove'
    },
    animals: {
      label: 'Number of animals'
    },
    packages: {
      label: 'Number of packages (when required)',
      hint: 'Such as crates, bags or boxes'
    },
    errors: {
      animalsRequired: 'Enter the number of animals',
      animalsWholeNumber: 'Enter a whole number greater than 0',
      animalsAboveMax: (max) =>
        `Number of animals must be ${withThousandsSeparators(max)} or fewer`,
      packagesWholeNumber: 'Number of packages must be a whole number, like 5',
      packagesAboveMax: (max) =>
        `Number of packages must be ${withThousandsSeparators(max)} or fewer`,
      countDrop: (records, species, entered) =>
        `You have ${plural(records, 'identifier record')} for ${species} but entered ${plural(entered, 'animal')}. Remove identifier records or keep the higher count.`
    }
  },
  identification: {
    title: 'Identification details',
    inset:
      'You must add all animal identification details before the consignment arrives at the port of entry.',
    addAnotherCommodity: 'Add another commodity',
    changeAnimalCount: 'Change number of animals',
    summary: {
      change: 'Change'
    },
    identifierLabels: {
      animalIdentifierMicrochip: 'Microchip or transponder',
      animalIdentifierPassport: 'Passport',
      animalIdentifierTattoo: 'Tattoo',
      animalIdentifierEarTag: 'Ear tag',
      animalIdentifierIdentificationNumber: 'Identification number',
      animalIdentifierFlockId: 'Flock ID',
      animalIdentifierLegRing: 'Leg ring or band',
      animalIdentifierMarkClip: 'Mark or clip',
      animalIdentifierUniqueCode: 'Unique code',
      animalIdentifierClassification: 'Classification',
      animalIdentifierHatchingDate: 'Hatching date',
      animalIdentifierCollectionDate: 'Collection date',
      animalIdentifierProductionDate: 'Production date',
      horseName: 'Horse name',
      birdBreed: 'Bird breed',
      eggMark: 'Egg mark',
      identificationMark: 'Identification mark',
      batchNumber: 'Batch number',
      identificationDetails: 'Identification details',
      description: 'Description'
    },
    classifications: {
      BROILERS: 'Broilers',
      CLASS_A: 'Class A',
      CLASS_B: 'Class B',
      CROSS_BREED: 'Cross breed',
      FARMED_STOCK_FERTILIZED_EGGS: 'Farmed stock fertilized eggs',
      FARMED_STOCK_UNFERTILIZED_EGGS: 'Farmed stock unfertilized eggs',
      FARMED_STOCKS: 'Farmed stocks',
      FARMED_STOCKS_GAMETES: 'Farmed stocks gametes',
      FERTILIZED_EGGS: 'Fertilized eggs',
      GAMETES: 'Gametes',
      GRANDPARENT: 'Grandparent',
      LAYING_PULLETS: 'Laying pullets',
      OTHERS: 'Others',
      PARENTS: 'Parents',
      PURE_BREED: 'Pure breed',
      PURE_LINE: 'Pure line',
      UNFERTILIZED_EGGS: 'Unfertilized eggs',
      WILD_STOCKS: 'Wild stocks',
      WILD_STOCKS_GAMETE: 'Wild stocks gamete'
    },
    classificationSelectText: 'Select a classification',
    dateHint: sharedCopy.dateExample,
    table: {
      animalColumn: 'Animal',
      actionsHidden: 'Actions'
    },
    counter: (species, next, cap) =>
      `Enter details for ${species} ${next} of ${cap}`,
    overCount: (cap, species, entered, overBy) =>
      `This commodity line lists ${cap} ${species} animals but you have entered details for ${entered}. Remove ${overBy} to continue.`,
    animalRow: (number) => `Animal ${number}`,
    animalRowNamed: (species, number) => `${species} ${number}`,
    removeRow: 'Remove',
    removeRowAria: (number) => `animal ${number}`,
    saveAndAddAnother: 'Save and add another',
    saveAndFinish: 'Save and finish',
    errors: {
      identifierMax: {
        animalIdentifierMicrochip:
          'Microchip or transponder must be 58 characters or less',
        animalIdentifierPassport: 'Passport must be 58 characters or less',
        animalIdentifierTattoo: 'Tattoo must be 58 characters or less',
        animalIdentifierEarTag: 'Ear tag must be 58 characters or less',
        animalIdentifierIdentificationNumber:
          'Identification number must be 58 characters or less',
        animalIdentifierFlockId: 'Flock ID must be 58 characters or less',
        animalIdentifierLegRing:
          'Leg ring or band must be 58 characters or less',
        animalIdentifierMarkClip: 'Mark or clip must be 58 characters or less',
        animalIdentifierUniqueCode: 'Unique code must be 58 characters or less',
        horseName: 'Horse name must be 58 characters or less',
        birdBreed: 'Bird breed must be 58 characters or less',
        eggMark: 'Egg mark must be 58 characters or less',
        identificationMark: 'Identification mark must be 58 characters or less',
        batchNumber: 'Batch number must be 58 characters or less',
        identificationDetails:
          'Identification details must be 58 characters or less',
        description: 'Description must be 58 characters or less'
      },
      classificationNotAChoice: 'Select a classification from the list',
      dateInvalid: {
        animalIdentifierHatchingDate: 'Enter a real hatching date',
        animalIdentifierCollectionDate: 'Enter a real collection date',
        animalIdentifierProductionDate: 'Enter a real production date'
      },
      atLeastOneIdentifier: 'Enter at least one identifier for this animal',
      capReached: (cap) =>
        `You have already entered details for all ${cap} animals — remove a record before adding another`
    }
  }
}
