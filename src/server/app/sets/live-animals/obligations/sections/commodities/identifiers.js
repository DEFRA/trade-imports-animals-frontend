import {
  batchNumberCommodityCodes,
  birdBreedCommodityCodes,
  classificationCommodityCodes,
  codesWithNoDescription,
  codesWithNoIdentificationDetails,
  collectionDateCommodityCodes,
  earTagCommodityCodes,
  eggMarkCommodityCodes,
  flockIdCommodityCodes,
  hatchingDateCommodityCodes,
  horseNameCodeSpecies,
  identificationMarkCommodityCodes,
  identificationNumberCommodityCodes,
  identifiedCommodityCodes,
  legRingCommodityCodes,
  markClipCommodityCodes,
  microchipCommodityCodes,
  passportCommodityCodes,
  permanentAddressCodeSpecies,
  productionDateCommodityCodes,
  tattooCommodityCodes,
  uniqueCodeCommodityCodes
} from '../../../services/commodities/index.js'
import {
  allowListed,
  allowListedPairs,
  moreThanOne,
  notInUnionOf
} from '../../../../../model/obligations/helpers/index.js'
import { commodityCode, commodityLine, speciesLatinName } from './lines.js'

const microchipReason = {
  code: 'obligation.microchip.applicable.becauseMicrochipCommodity',
  explanation:
    'microchip applies on units of lines whose commodityCode is in the microchip list'
}

const passportReason = {
  code: 'obligation.passport.applicable.becausePassportCommodity',
  explanation:
    'passport applies on units of lines whose commodityCode is in the passport list'
}

const tattooReason = {
  code: 'obligation.tattoo.applicable.becauseTattooCommodity',
  explanation:
    'tattoo applies on units of lines whose commodityCode is in the tattoo list'
}

const earTagReason = {
  code: 'obligation.earTag.applicable.becauseEarTagCommodity',
  explanation:
    'earTag applies on units of lines whose commodityCode is in the ear-tag list'
}

const identificationNumberReason = {
  code: 'obligation.identificationNumber.applicable.becauseIdentificationNumberCommodity',
  explanation:
    'identificationNumber applies on units of lines whose commodityCode is in the identification-number list'
}

const flockIdReason = {
  code: 'obligation.flockId.applicable.becauseFlockIdCommodity',
  explanation:
    'flockId applies on units of lines whose commodityCode is in the flock-id list'
}

const legRingReason = {
  code: 'obligation.legRing.applicable.becauseLegRingCommodity',
  explanation:
    'legRing applies on units of lines whose commodityCode is in the leg-ring list'
}

const markClipReason = {
  code: 'obligation.markClip.applicable.becauseMarkClipCommodity',
  explanation:
    'markClip applies on units of lines whose commodityCode is in the mark-clip list'
}

const uniqueCodeReason = {
  code: 'obligation.uniqueCode.applicable.becauseUniqueCodeCommodity',
  explanation:
    'uniqueCode applies on units of lines whose commodityCode is in the unique-code list'
}

const classificationReason = {
  code: 'obligation.classification.applicable.becauseClassifiedCommodity',
  explanation:
    'classification applies on units of lines whose commodityCode is in the classification list'
}

const hatchingDateReason = {
  code: 'obligation.hatchingDate.applicable.becauseHatchingDateCommodity',
  explanation:
    'hatchingDate applies on units of lines whose commodityCode is in the hatching-date list'
}

const horseNameReason = {
  code: 'obligation.horseName.applicable.becauseHorseCommodity',
  explanation:
    'horseName applies on units of lines whose commodityCode and species pair is in the horse-name list'
}

const identificationDetailsReason = {
  code: 'obligation.identificationDetails.applicable.becauseAdditionalDetailsCommodity',
  explanation:
    'identificationDetails applies on units of lines whose commodity asks for it, and on units of any commodity the mapping does not cover'
}

const descriptionReason = {
  code: 'obligation.description.applicable.becauseAdditionalDetailsCommodity',
  explanation:
    'description applies on units of lines whose commodity asks for it, and on units of any commodity the mapping does not cover'
}

const collectionDateReason = {
  code: 'obligation.collectionDate.applicable.becauseCollectionDateCommodity',
  explanation:
    'collectionDate applies on units of lines whose commodityCode is in the collection-date list'
}

const productionDateReason = {
  code: 'obligation.productionDate.applicable.becauseProductionDateCommodity',
  explanation:
    'productionDate applies on units of lines whose commodityCode is in the production-date list'
}

const eggMarkReason = {
  code: 'obligation.eggMark.applicable.becauseEggMarkCommodity',
  explanation:
    'eggMark applies on units of lines whose commodityCode is in the egg-mark list'
}

const identificationMarkReason = {
  code: 'obligation.identificationMark.applicable.becauseIdentificationMarkCommodity',
  explanation:
    'identificationMark applies on units of lines whose commodityCode is in the identification-mark list'
}

const batchNumberReason = {
  code: 'obligation.batchNumber.applicable.becauseBatchNumberCommodity',
  explanation:
    'batchNumber applies on units of lines whose commodityCode is in the batch-number list'
}

const birdBreedReason = {
  code: 'obligation.birdBreed.applicable.becauseBirdBreedCommodity',
  explanation:
    'birdBreed applies on units of lines whose commodityCode is in the bird-breed list'
}

const permanentAddressReason = {
  code: 'obligation.permanentAddress.applicable.becausePermanentAddressLine',
  explanation:
    'permanentAddress applies on units of lines whose commodityCode and species pair is in the permanent-address list'
}

const permanentAddressOriginReason = {
  code: 'obligation.permanentAddressOrigin.applicable.becausePermanentAddressLine',
  explanation:
    'permanentAddressOrigin applies on units of lines whose commodityCode and species pair is in the permanent-address list'
}

const MICROCHIP_ID = '8f030bfa-0734-40c8-9d9e-b9e95dac4724'
const PASSPORT_ID = '39657a80-91a2-4fc6-8345-9f0617284a51'
const TATTOO_ID = '3a768b91-a2b3-4fd7-8456-a01728395b62'
const EAR_TAG_ID = '3b879ca2-b3c4-4fe8-8567-a1283a4a6c73'
const HORSE_NAME_ID = '3c98adb3-c4d5-4ff9-8678-a2394b5b7d84'
const IDENTIFICATION_DETAILS_ID = '5a1b2c3d-4e5f-4a61-8b72-9c3d4e5f6a71'
const DESCRIPTION_ID = '5b2c3d4e-5f6a-4b72-8c83-0d4e5f6a7b82'
const IDENTIFICATION_NUMBER_ID = '6c3d4e5f-6a7b-4c83-8d94-1e5f6a7b8c93'
const FLOCK_ID_ID = '6d4e5f6a-7b8c-4d94-8ea5-2f6a7b8c9da4'
const LEG_RING_ID = '6e5f6a7b-8c9d-4ea5-8fb6-3a7b8c9daeb5'
const MARK_CLIP_ID = '6f6a7b8c-9dae-4fb6-8ac7-4b8c9daebfc6'
const UNIQUE_CODE_ID = '7a7b8c9d-aebf-4ac7-8bd8-5c9daebfcad7'
const CLASSIFICATION_ID = '7b8c9dae-bfca-4bd8-8ce9-6daebfcadbe8'
const HATCHING_DATE_ID = '7c9daebf-cadb-4ce9-8dfa-7ebfcadbecf9'
const COLLECTION_DATE_ID = '8a1c2e4f-6b8d-4a0c-9e2f-1b3d5f7a9c1e'
const PRODUCTION_DATE_ID = '8b2d3f5a-7c9e-4b1d-8f3a-2c4e6a8b0d2f'
const EGG_MARK_ID = '8c3e4a6b-8d0f-4c2e-9a4b-3d5f7b9c1e3a'
const IDENTIFICATION_MARK_ID = '8d4f5b7c-9e1a-4d3f-8b5c-4e6a8c0d2f4b'
const BATCH_NUMBER_ID = '8e5a6c8d-0f2b-4e4a-9c6d-5f7b9d1e3a5c'
const BIRD_BREED_ID = '8f6b7d9e-1a3c-4f5b-8d7e-6a8c0e2f4b6d'

export const unitRecord = {
  id: '385d6e7f-8091-4eb5-8234-8ef506172940',
  name: 'animalIdentifiers',
  within: commodityLine,
  requires: {
    anyOfIds: [
      MICROCHIP_ID,
      PASSPORT_ID,
      TATTOO_ID,
      EAR_TAG_ID,
      HORSE_NAME_ID,
      IDENTIFICATION_NUMBER_ID,
      FLOCK_ID_ID,
      LEG_RING_ID,
      MARK_CLIP_ID,
      UNIQUE_CODE_ID,
      IDENTIFICATION_DETAILS_ID,
      DESCRIPTION_ID,
      EGG_MARK_ID,
      IDENTIFICATION_MARK_ID,
      BATCH_NUMBER_ID,
      BIRD_BREED_ID
    ],
    errorCode: 'obligation.unitRecord.identifiersRequired',
    floorAppliesToParent: moreThanOne(
      allowListed(commodityCode, identifiedCommodityCodes, null)
    )
  }
}

export const microchip = {
  id: MICROCHIP_ID,
  name: 'animalIdentifierMicrochip',
  code: 'MICROCHIP',
  within: unitRecord,
  status: 'optional',
  applyTo: allowListed(commodityCode, microchipCommodityCodes, unitRecord, [
    microchipReason
  ])
}

export const passport = {
  id: PASSPORT_ID,
  name: 'animalIdentifierPassport',
  code: 'PASSPORT',
  within: unitRecord,
  status: 'optional',
  applyTo: allowListed(commodityCode, passportCommodityCodes, unitRecord, [
    passportReason
  ])
}

export const tattoo = {
  id: TATTOO_ID,
  name: 'animalIdentifierTattoo',
  code: 'TATTOO',
  within: unitRecord,
  status: 'optional',
  applyTo: allowListed(commodityCode, tattooCommodityCodes, unitRecord, [
    tattooReason
  ])
}

export const earTag = {
  id: EAR_TAG_ID,
  name: 'animalIdentifierEarTag',
  code: 'EAR_TAG',
  within: unitRecord,
  status: 'optional',
  applyTo: allowListed(commodityCode, earTagCommodityCodes, unitRecord, [
    earTagReason
  ])
}

export const identificationNumber = {
  id: IDENTIFICATION_NUMBER_ID,
  name: 'animalIdentifierIdentificationNumber',
  code: 'IDENTIFICATION_NUMBER',
  within: unitRecord,
  status: 'optional',
  applyTo: allowListed(
    commodityCode,
    identificationNumberCommodityCodes,
    unitRecord,
    [identificationNumberReason]
  )
}

export const flockId = {
  id: FLOCK_ID_ID,
  name: 'animalIdentifierFlockId',
  code: 'FLOCK_ID',
  within: unitRecord,
  status: 'optional',
  applyTo: allowListed(commodityCode, flockIdCommodityCodes, unitRecord, [
    flockIdReason
  ])
}

export const legRing = {
  id: LEG_RING_ID,
  name: 'animalIdentifierLegRing',
  code: 'LEG_RING',
  within: unitRecord,
  status: 'optional',
  applyTo: allowListed(commodityCode, legRingCommodityCodes, unitRecord, [
    legRingReason
  ])
}

export const markClip = {
  id: MARK_CLIP_ID,
  name: 'animalIdentifierMarkClip',
  code: 'MARK_CLIP',
  within: unitRecord,
  status: 'optional',
  applyTo: allowListed(commodityCode, markClipCommodityCodes, unitRecord, [
    markClipReason
  ])
}

export const uniqueCode = {
  id: UNIQUE_CODE_ID,
  name: 'animalIdentifierUniqueCode',
  code: 'UNIQUE_CODE',
  within: unitRecord,
  status: 'optional',
  applyTo: allowListed(commodityCode, uniqueCodeCommodityCodes, unitRecord, [
    uniqueCodeReason
  ])
}

export const classification = {
  id: CLASSIFICATION_ID,
  name: 'animalIdentifierClassification',
  code: 'CLASSIFICATION',
  within: unitRecord,
  status: 'optional',
  applyTo: allowListed(
    commodityCode,
    classificationCommodityCodes,
    unitRecord,
    [classificationReason]
  )
}

export const hatchingDate = {
  id: HATCHING_DATE_ID,
  name: 'animalIdentifierHatchingDate',
  code: 'HATCHING_DATE',
  within: unitRecord,
  status: 'optional',
  applyTo: allowListed(commodityCode, hatchingDateCommodityCodes, unitRecord, [
    hatchingDateReason
  ])
}

export const horseName = {
  id: HORSE_NAME_ID,
  name: 'horseName',
  within: unitRecord,
  status: 'optional',
  applyTo: allowListedPairs(
    commodityCode,
    speciesLatinName,
    horseNameCodeSpecies,
    unitRecord,
    [horseNameReason]
  )
}

export const identificationDetails = {
  id: IDENTIFICATION_DETAILS_ID,
  name: 'identificationDetails',
  code: 'IDENTIFICATION_DETAILS',
  within: unitRecord,
  status: 'optional',
  applyTo: notInUnionOf(
    commodityCode,
    codesWithNoIdentificationDetails,
    unitRecord,
    [identificationDetailsReason]
  )
}

export const description = {
  id: DESCRIPTION_ID,
  name: 'description',
  code: 'DESCRIPTION',
  within: unitRecord,
  status: 'optional',
  applyTo: notInUnionOf(commodityCode, codesWithNoDescription, unitRecord, [
    descriptionReason
  ])
}

export const eggMark = {
  id: EGG_MARK_ID,
  name: 'eggMark',
  code: 'EGG_MARK',
  within: unitRecord,
  status: 'optional',
  applyTo: allowListed(commodityCode, eggMarkCommodityCodes, unitRecord, [
    eggMarkReason
  ])
}

export const identificationMark = {
  id: IDENTIFICATION_MARK_ID,
  name: 'identificationMark',
  code: 'IDENTIFICATION_MARK',
  within: unitRecord,
  status: 'optional',
  applyTo: allowListed(
    commodityCode,
    identificationMarkCommodityCodes,
    unitRecord,
    [identificationMarkReason]
  )
}

export const batchNumber = {
  id: BATCH_NUMBER_ID,
  name: 'batchNumber',
  code: 'BATCH_NUMBER',
  within: unitRecord,
  status: 'optional',
  applyTo: allowListed(commodityCode, batchNumberCommodityCodes, unitRecord, [
    batchNumberReason
  ])
}

export const birdBreed = {
  id: BIRD_BREED_ID,
  name: 'birdBreed',
  code: 'BIRD_BREED',
  within: unitRecord,
  status: 'optional',
  applyTo: allowListed(commodityCode, birdBreedCommodityCodes, unitRecord, [
    birdBreedReason
  ])
}

export const collectionDate = {
  id: COLLECTION_DATE_ID,
  name: 'animalIdentifierCollectionDate',
  code: 'COLLECTION_DATE',
  within: unitRecord,
  status: 'optional',
  applyTo: allowListed(
    commodityCode,
    collectionDateCommodityCodes,
    unitRecord,
    [collectionDateReason]
  )
}

export const productionDate = {
  id: PRODUCTION_DATE_ID,
  name: 'animalIdentifierProductionDate',
  code: 'PRODUCTION_DATE',
  within: unitRecord,
  status: 'optional',
  applyTo: allowListed(
    commodityCode,
    productionDateCommodityCodes,
    unitRecord,
    [productionDateReason]
  )
}

const permanentAddressPairGate = (reasons) =>
  allowListedPairs(
    commodityCode,
    speciesLatinName,
    permanentAddressCodeSpecies,
    unitRecord,
    reasons
  )

export const permanentAddress = {
  id: '3fcbd0e6-f708-4c2c-89ab-a56c7e8ea0b7',
  name: 'permanentAddress',
  within: unitRecord,
  status: 'mandatory',
  applyTo: permanentAddressPairGate([permanentAddressReason])
}

export const permanentAddressOrigin = {
  id: '4e1f2a3b-5c6d-4f70-8e81-9f2a3b4c5d6e',
  name: 'permanentAddressOrigin',
  within: unitRecord,
  status: 'optional',
  applyTo: permanentAddressPairGate([permanentAddressOriginReason])
}
