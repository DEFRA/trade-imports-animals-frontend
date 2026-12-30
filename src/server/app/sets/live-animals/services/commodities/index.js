import {
  ADDITIONAL_DETAILS,
  BATCH_NUMBER_CODES,
  CLASSIFICATION,
  CLASSIFICATION_CODES,
  CODES_WITH_NO_DESCRIPTION,
  CODES_WITH_NO_IDENTIFICATION_DETAILS,
  COLLECTION_DATE_CODES,
  COMMODITY_DESCRIPTIONS,
  COMMODITY_FIELDS,
  COMMODITY_NAMES_BY_CODE,
  CPH_REQUIRED_CODES,
  EAR_TAG_CODES,
  EGG_MARK_CODES,
  FLOCK_ID_CODES,
  HATCHING_DATE_CODES,
  IDENTIFICATION_MARK_CODES,
  PRODUCTION_DATE_CODES,
  IDENTIFICATION_NUMBER_CODES,
  LEG_RING_CODES,
  MARK_CLIP_CODES,
  UNIQUE_CODE_CODES,
  HORSE_NAME_CODE_SPECIES,
  IDENTIFIED_CODES,
  IDENTIFIED_ONCE_PER_SPECIES_CODES,
  identifierNameOf,
  MICROCHIP_CODES,
  PACKAGE_COUNT_CODES,
  PASSPORT_CODES,
  PERMANENT_ADDRESS_CODE_SPECIES,
  PER_SPECIES_CODE,
  TATTOO_CODES,
  UNWEANED_CODES
} from './rules.js'

export const listsSpeciesIndividually = (code) => code === PER_SPECIES_CODE

export const packageCountCommodityCodes = () => PACKAGE_COUNT_CODES

export const identifiersFor = (code) =>
  (COMMODITY_FIELDS[code]?.identifiers ?? []).map(identifierNameOf)

export const codesWithNoDescription = () => CODES_WITH_NO_DESCRIPTION

export const codesWithNoIdentificationDetails = () =>
  CODES_WITH_NO_IDENTIFICATION_DETAILS

export const eggMarkCommodityCodes = () => EGG_MARK_CODES

export const identificationMarkCommodityCodes = () => IDENTIFICATION_MARK_CODES

export const batchNumberCommodityCodes = () => BATCH_NUMBER_CODES

export const collectionDateCommodityCodes = () => COLLECTION_DATE_CODES

export const productionDateCommodityCodes = () => PRODUCTION_DATE_CODES

const additionalDetailsFor = (code) =>
  code in COMMODITY_FIELDS
    ? (COMMODITY_FIELDS[code].additionalDetails ?? [])
    : ADDITIONAL_DETAILS

export const classificationsFor = (code) =>
  COMMODITY_FIELDS[code]?.classifications ?? []

export const classificationCommodityCodes = () => CLASSIFICATION_CODES

export const datesFor = (code) => COMMODITY_FIELDS[code]?.dates ?? []

export const hatchingDateCommodityCodes = () => HATCHING_DATE_CODES

export const identificationFieldsFor = (code) => [
  ...identifiersFor(code),
  ...(classificationsFor(code).length > 0 ? [CLASSIFICATION] : []),
  ...additionalDetailsFor(code),
  ...datesFor(code)
]

export const commodityDescriptionFor = (code) => COMMODITY_DESCRIPTIONS[code]

export const commodityNameFor = (code) => COMMODITY_NAMES_BY_CODE[code]

export const microchipCommodityCodes = () => MICROCHIP_CODES

export const passportCommodityCodes = () => PASSPORT_CODES

export const tattooCommodityCodes = () => TATTOO_CODES

export const earTagCommodityCodes = () => EAR_TAG_CODES

export const flockIdCommodityCodes = () => FLOCK_ID_CODES

export const identificationNumberCommodityCodes = () =>
  IDENTIFICATION_NUMBER_CODES

export const legRingCommodityCodes = () => LEG_RING_CODES

export const markClipCommodityCodes = () => MARK_CLIP_CODES

export const uniqueCodeCommodityCodes = () => UNIQUE_CODE_CODES

export const horseNameCodeSpecies = () => HORSE_NAME_CODE_SPECIES

export const identifiedCommodityCodes = () => IDENTIFIED_CODES

export const identifiedOncePerSpeciesCommodityCodes = () =>
  IDENTIFIED_ONCE_PER_SPECIES_CODES

export const permanentAddressCodeSpecies = () => PERMANENT_ADDRESS_CODE_SPECIES

export const unweanedCommodityCodes = () => UNWEANED_CODES

export const cphRequiredCommodityCodes = () => CPH_REQUIRED_CODES
