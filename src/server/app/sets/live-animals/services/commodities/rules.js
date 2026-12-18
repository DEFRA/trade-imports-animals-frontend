export const HORSES_CODE = '0101'
export const CATTLE_CODE = '0102'
export const SWINE_CODE = '0103'
export const SHEEP_CODE = '010410'
export const GOAT_CODE = '010420'
export const OTHER_LIVE_MAMMALS_CODE = '01061900'
export const LIVE_FISH_CODE = '0301'

const HORSE_NAME_SPECIES = 'Equus cabalus'

const EAR_TAG = 'animalIdentifierEarTag'
const FLOCK_ID = 'animalIdentifierFlockId'
const IDENTIFICATION_NUMBER = 'animalIdentifierIdentificationNumber'
const LEG_RING = 'animalIdentifierLegRing'
const MARK_CLIP = 'animalIdentifierMarkClip'
const MICROCHIP = 'animalIdentifierMicrochip'
const PASSPORT = 'animalIdentifierPassport'
const TATTOO = 'animalIdentifierTattoo'
const UNIQUE_CODE = 'animalIdentifierUniqueCode'
const HORSE_NAME = { name: 'horseName', species: HORSE_NAME_SPECIES }

const DESCRIPTION = 'description'
const IDENTIFICATION_DETAILS = 'identificationDetails'
const EGG_MARK = 'eggMark'
const IDENTIFICATION_MARK = 'identificationMark'
const BATCH_NUMBER = 'batchNumber'

export const ADDITIONAL_DETAILS = [DESCRIPTION, IDENTIFICATION_DETAILS]

const HATCHING_EGG_DETAILS = [
  EGG_MARK,
  IDENTIFICATION_MARK,
  DESCRIPTION,
  BATCH_NUMBER
]

export const CLASSIFICATION = 'animalIdentifierClassification'

export const HATCHING_DATE = 'animalIdentifierHatchingDate'

export const COLLECTION_DATE = 'animalIdentifierCollectionDate'

export const PRODUCTION_DATE = 'animalIdentifierProductionDate'

export const POULTRY_CLASSIFICATIONS = [
  'BROILERS',
  'GRANDPARENT',
  'LAYING_PULLETS',
  'PARENTS',
  'PURE_LINE',
  'OTHERS'
]

export const GAME_BIRD_CLASSIFICATIONS = [
  'BROILERS',
  'CLASS_A',
  'CLASS_B',
  'CROSS_BREED',
  'FARMED_STOCK_FERTILIZED_EGGS',
  'FARMED_STOCK_UNFERTILIZED_EGGS',
  'FARMED_STOCKS',
  'FARMED_STOCKS_GAMETES',
  'FERTILIZED_EGGS',
  'GAMETES',
  'GRANDPARENT',
  'LAYING_PULLETS',
  'OTHERS',
  'PARENTS',
  'PURE_BREED',
  'PURE_LINE',
  'UNFERTILIZED_EGGS',
  'WILD_STOCKS',
  'WILD_STOCKS_GAMETE'
]

const DAY_OLD_CHICKS = {
  identifiedOncePerSpecies: true,
  identifiers: [FLOCK_ID],
  classifications: POULTRY_CLASSIFICATIONS,
  additionalDetails: ADDITIONAL_DETAILS,
  dates: [HATCHING_DATE]
}

const POULTRY_FLOCK = {
  identifiedOncePerSpecies: true,
  identifiers: [FLOCK_ID],
  classifications: POULTRY_CLASSIFICATIONS,
  additionalDetails: ADDITIONAL_DETAILS
}

const GAME_BIRD_FLOCK = {
  identifiedOncePerSpecies: true,
  identifiers: [FLOCK_ID],
  classifications: GAME_BIRD_CLASSIFICATIONS,
  additionalDetails: ADDITIONAL_DETAILS,
  dates: [HATCHING_DATE]
}

const HATCHING_EGGS = {
  identifiedOncePerSpecies: true,
  classifications: GAME_BIRD_CLASSIFICATIONS,
  additionalDetails: HATCHING_EGG_DETAILS,
  dates: [COLLECTION_DATE, PRODUCTION_DATE, HATCHING_DATE]
}

export const COMMODITY_FIELDS = {
  [HORSES_CODE]: { identifiers: [PASSPORT, MICROCHIP, HORSE_NAME] },
  [CATTLE_CODE]: { identifiers: [PASSPORT, EAR_TAG, IDENTIFICATION_NUMBER] },
  [SWINE_CODE]: { identifiers: [EAR_TAG, IDENTIFICATION_NUMBER] },
  [SHEEP_CODE]: { identifiers: [EAR_TAG, IDENTIFICATION_NUMBER] },
  [GOAT_CODE]: {
    identifiers: [MICROCHIP, EAR_TAG, IDENTIFICATION_NUMBER]
  },
  '01051111': DAY_OLD_CHICKS,
  '01051200': DAY_OLD_CHICKS,
  '01051300': DAY_OLD_CHICKS,
  '01051400': DAY_OLD_CHICKS,
  '01051500': DAY_OLD_CHICKS,
  '01059400': POULTRY_FLOCK,
  '01059910': POULTRY_FLOCK,
  '01059920': POULTRY_FLOCK,
  '01059930': POULTRY_FLOCK,
  '01059950': POULTRY_FLOCK,
  '01061410': { identifiers: [MICROCHIP] },
  '01061490': {
    identifiers: [MICROCHIP],
    additionalDetails: ADDITIONAL_DETAILS
  },
  [OTHER_LIVE_MAMMALS_CODE]: { identifiers: [PASSPORT, MICROCHIP, TATTOO] },
  '01062000': { additionalDetails: ADDITIONAL_DETAILS },
  '01063100': { identifiers: [MICROCHIP, LEG_RING] },
  '01063200': {
    identifiers: [MICROCHIP, LEG_RING],
    additionalDetails: [DESCRIPTION]
  },
  '01063300': {
    identifiers: [MICROCHIP, LEG_RING, MARK_CLIP, UNIQUE_CODE],
    classifications: POULTRY_CLASSIFICATIONS,
    additionalDetails: ADDITIONAL_DETAILS
  },
  '01063910': {
    classifications: POULTRY_CLASSIFICATIONS,
    additionalDetails: ADDITIONAL_DETAILS
  },
  '01063980': GAME_BIRD_FLOCK,
  '01064100': {
    identifiedOncePerSpecies: true,
    additionalDetails: ADDITIONAL_DETAILS
  },
  '01064900': {
    identifiedOncePerSpecies: true,
    additionalDetails: ADDITIONAL_DETAILS
  },
  '04071100': HATCHING_EGGS,
  '04071911': HATCHING_EGGS,
  '04071919': HATCHING_EGGS
}

export const identifierNameOf = (entry) =>
  typeof entry === 'string' ? entry : entry.name

const identifiersOn = (code) => COMMODITY_FIELDS[code]?.identifiers ?? []

const additionalDetailsOn = (code) =>
  COMMODITY_FIELDS[code]?.additionalDetails ?? []

const classificationsOn = (code) =>
  COMMODITY_FIELDS[code]?.classifications ?? []

const datesOn = (code) => COMMODITY_FIELDS[code]?.dates ?? []

const codesOrSpeciesPairsCarrying = (identifier) =>
  Object.keys(COMMODITY_FIELDS).flatMap((code) => {
    const entry = identifiersOn(code).find(
      (candidate) => identifierNameOf(candidate) === identifier
    )
    if (!entry) {
      return []
    }
    return typeof entry === 'string' ? [code] : [[code, entry.species]]
  })

export const MICROCHIP_CODES = codesOrSpeciesPairsCarrying(MICROCHIP)

export const PASSPORT_CODES = codesOrSpeciesPairsCarrying(PASSPORT)

export const TATTOO_CODES = codesOrSpeciesPairsCarrying(TATTOO)

export const EAR_TAG_CODES = codesOrSpeciesPairsCarrying(EAR_TAG)

export const FLOCK_ID_CODES = codesOrSpeciesPairsCarrying(FLOCK_ID)

export const IDENTIFICATION_NUMBER_CODES = codesOrSpeciesPairsCarrying(
  IDENTIFICATION_NUMBER
)

export const LEG_RING_CODES = codesOrSpeciesPairsCarrying(LEG_RING)

export const MARK_CLIP_CODES = codesOrSpeciesPairsCarrying(MARK_CLIP)

export const UNIQUE_CODE_CODES = codesOrSpeciesPairsCarrying(UNIQUE_CODE)

export const HORSE_NAME_CODE_SPECIES = codesOrSpeciesPairsCarrying(
  identifierNameOf(HORSE_NAME)
)

export const IDENTIFIED_CODES = Object.keys(COMMODITY_FIELDS).filter(
  (code) => identifiersOn(code).length > 0
)

export const IDENTIFIED_ONCE_PER_SPECIES_CODES = Object.keys(
  COMMODITY_FIELDS
).filter((code) => COMMODITY_FIELDS[code].identifiedOncePerSpecies === true)

const codesAsked = (field) =>
  Object.keys(COMMODITY_FIELDS).filter((code) =>
    additionalDetailsOn(code).includes(field)
  )

const codesNotAsked = (field) =>
  Object.keys(COMMODITY_FIELDS).filter(
    (code) => !additionalDetailsOn(code).includes(field)
  )

export const CODES_WITH_NO_DESCRIPTION = codesNotAsked(DESCRIPTION)

export const CODES_WITH_NO_IDENTIFICATION_DETAILS = codesNotAsked(
  IDENTIFICATION_DETAILS
)

export const EGG_MARK_CODES = codesAsked(EGG_MARK)

export const IDENTIFICATION_MARK_CODES = codesAsked(IDENTIFICATION_MARK)

export const BATCH_NUMBER_CODES = codesAsked(BATCH_NUMBER)

export const CLASSIFICATION_CODES = Object.keys(COMMODITY_FIELDS).filter(
  (code) => classificationsOn(code).length > 0
)

const codesAskedForDate = (date) =>
  Object.keys(COMMODITY_FIELDS).filter((code) => datesOn(code).includes(date))

export const HATCHING_DATE_CODES = codesAskedForDate(HATCHING_DATE)

export const COLLECTION_DATE_CODES = codesAskedForDate(COLLECTION_DATE)

export const PRODUCTION_DATE_CODES = codesAskedForDate(PRODUCTION_DATE)

export const PACKAGE_COUNT_CODES = [
  HORSES_CODE,
  CATTLE_CODE,
  SWINE_CODE,
  SHEEP_CODE,
  GOAT_CODE,
  '01051111',
  '01051200',
  '01051300',
  '01051400',
  '01051500',
  '01059400',
  '01059910',
  '01059920',
  '01059930',
  '01059950',
  '01061410',
  OTHER_LIVE_MAMMALS_CODE,
  '01062000',
  '01063100',
  '01063200',
  '01063980',
  '01064100',
  '01064900'
]

const PERMANENT_ADDRESS_SPECIES = {
  [OTHER_LIVE_MAMMALS_CODE]: [
    'Felis catus',
    'Canis familiaris',
    'Mustela putorius furo'
  ]
}

export const PERMANENT_ADDRESS_CODE_SPECIES = Object.entries(
  PERMANENT_ADDRESS_SPECIES
).flatMap(([code, latinNames]) =>
  latinNames.map((latinName) => [code, latinName])
)

export const UNWEANED_CODES = [
  HORSES_CODE,
  CATTLE_CODE,
  SWINE_CODE,
  SHEEP_CODE,
  GOAT_CODE
]

export const CPH_REQUIRED_CODES = [
  CATTLE_CODE,
  SWINE_CODE,
  SHEEP_CODE,
  GOAT_CODE,
  '01051111',
  '01051200',
  '01051300',
  '01051400',
  '01051500',
  '01059400',
  '01059910',
  '01059920',
  '01059930',
  '01059950',
  '04071100',
  '04071911',
  '04071919'
]

export const PER_SPECIES_CODE = OTHER_LIVE_MAMMALS_CODE

export const COMMODITY_DESCRIPTIONS = {
  [HORSES_CODE]: 'Live horses, asses, mules and hinnies',
  [CATTLE_CODE]: 'Live bovine animals',
  [OTHER_LIVE_MAMMALS_CODE]: 'Other live animals',
  [LIVE_FISH_CODE]: 'Live fish'
}

export const COMMODITY_NAMES_BY_CODE = {
  [HORSES_CODE]: 'Horse',
  [CATTLE_CODE]: 'Cattle',
  [LIVE_FISH_CODE]: 'Fish'
}
