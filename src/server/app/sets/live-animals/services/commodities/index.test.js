import { describe, expect, it } from 'vitest'

import {
  classificationCommodityCodes,
  classificationsFor,
  datesFor,
  hatchingDateCommodityCodes,
  identificationFieldsFor,
  codesWithNoDescription,
  codesWithNoIdentificationDetails,
  collectionDateCommodityCodes,
  productionDateCommodityCodes,
  cphRequiredCommodityCodes,
  earTagCommodityCodes,
  flockIdCommodityCodes,
  horseNameCodeSpecies,
  identificationNumberCommodityCodes,
  identifiedCommodityCodes,
  identifiedOncePerSpeciesCommodityCodes,
  identifiersFor,
  legRingCommodityCodes,
  markClipCommodityCodes,
  uniqueCodeCommodityCodes,
  commodityDescriptionFor,
  commodityNameFor,
  microchipCommodityCodes,
  packageCountCommodityCodes,
  passportCommodityCodes,
  permanentAddressCodeSpecies,
  listsSpeciesIndividually,
  tattooCommodityCodes
} from './index.js'
import {
  CATTLE_CODE,
  GOAT_CODE,
  HORSES_CODE,
  OTHER_LIVE_MAMMALS_CODE,
  SHEEP_CODE,
  SWINE_CODE
} from './rules.js'
import {
  OSTRICHES_CODE,
  POULTRY_DAY_OLD_CHICKS_CODE,
  REPTILES_CODE
} from '../../journeys/linear/features/commodities/search/test-support.js'

const CODE_OUTSIDE_THE_MAPPING = 'not-a-code'
const POULTRY_BREEDING_CODE = '01059400'

describe('#listsSpeciesIndividually', () => {
  it('Should hold for code 01061900 and for no other', () => {
    expect(
      packageCountCommodityCodes().filter(listsSpeciesIndividually)
    ).toEqual([OTHER_LIVE_MAMMALS_CODE])
    expect(listsSpeciesIndividually(OSTRICHES_CODE)).toBe(false)
  })
})

describe('#identifiersFor', () => {
  it('Should give each code its identifiers in the order it asks for them', () => {
    expect(identifiersFor(CATTLE_CODE)).toEqual([
      'animalIdentifierPassport',
      'animalIdentifierEarTag',
      'animalIdentifierIdentificationNumber'
    ])
    expect(identifiersFor(HORSES_CODE)).toEqual([
      'animalIdentifierPassport',
      'animalIdentifierMicrochip',
      'horseName'
    ])
    expect(identifiersFor(OTHER_LIVE_MAMMALS_CODE)).toEqual([
      'animalIdentifierPassport',
      'animalIdentifierMicrochip',
      'animalIdentifierTattoo'
    ])
    expect(identifiersFor(SWINE_CODE)).toEqual([
      'animalIdentifierEarTag',
      'animalIdentifierIdentificationNumber'
    ])
    expect(identifiersFor(SHEEP_CODE)).toEqual([
      'animalIdentifierEarTag',
      'animalIdentifierIdentificationNumber'
    ])
    expect(identifiersFor(GOAT_CODE)).toEqual([
      'animalIdentifierMicrochip',
      'animalIdentifierEarTag',
      'animalIdentifierIdentificationNumber'
    ])
    expect(identifiersFor(POULTRY_DAY_OLD_CHICKS_CODE)).toEqual([
      'animalIdentifierFlockId'
    ])
    expect(identifiersFor(OSTRICHES_CODE)).toEqual([
      'animalIdentifierMicrochip',
      'animalIdentifierLegRing',
      'animalIdentifierMarkClip',
      'animalIdentifierUniqueCode'
    ])
  })

  it('Should give no identifiers for a code that carries none', () => {
    expect(identifiersFor(REPTILES_CODE)).toEqual([])
    expect(identifiersFor(CODE_OUTSIDE_THE_MAPPING)).toEqual([])
  })
})

describe('#identificationFieldsFor', () => {
  it('Should give a code its identifiers then its additional details, in the order the mapping asks them', () => {
    expect(identificationFieldsFor(OSTRICHES_CODE)).toEqual([
      'animalIdentifierMicrochip',
      'animalIdentifierLegRing',
      'animalIdentifierMarkClip',
      'animalIdentifierUniqueCode',
      'animalIdentifierClassification',
      'description',
      'identificationDetails'
    ])
  })

  it('Should order a code’s fields identifiers, classification, additional details, dates', () => {
    expect(identificationFieldsFor(POULTRY_DAY_OLD_CHICKS_CODE)).toEqual([
      'animalIdentifierFlockId',
      'animalIdentifierClassification',
      'description',
      'identificationDetails',
      'animalIdentifierHatchingDate'
    ])
  })

  it('Should give a code with no date none, whatever else it is asked for', () => {
    expect(identificationFieldsFor(POULTRY_BREEDING_CODE)).not.toContain(
      'animalIdentifierHatchingDate'
    )
    expect(identificationFieldsFor(OSTRICHES_CODE)).not.toContain(
      'animalIdentifierHatchingDate'
    )
  })

  it('Should give a code with no classification none, whatever else it is asked for', () => {
    expect(identificationFieldsFor(CATTLE_CODE)).not.toContain(
      'animalIdentifierClassification'
    )
    expect(identificationFieldsFor(REPTILES_CODE)).not.toContain(
      'animalIdentifierClassification'
    )
  })

  it('Should give a code asked for no additional details its identifiers alone', () => {
    expect(identificationFieldsFor(CATTLE_CODE)).toEqual([
      'animalIdentifierPassport',
      'animalIdentifierEarTag',
      'animalIdentifierIdentificationNumber'
    ])
  })

  it('Should give a code with no identifier of its own the two free-text answers', () => {
    expect(identificationFieldsFor(REPTILES_CODE)).toEqual([
      'description',
      'identificationDetails'
    ])
  })

  it('Should give a code the mapping does not cover the two free-text answers, so its card is never fieldless', () => {
    expect(identificationFieldsFor(CODE_OUTSIDE_THE_MAPPING)).toEqual([
      'description',
      'identificationDetails'
    ])
  })

  it('Should give a hatching-egg code its classification, its four additional details and its three dates, and no identifier', () => {
    expect(identificationFieldsFor('04071919')).toEqual([
      'animalIdentifierClassification',
      'eggMark',
      'identificationMark',
      'description',
      'batchNumber',
      'animalIdentifierCollectionDate',
      'animalIdentifierProductionDate',
      'animalIdentifierHatchingDate'
    ])
  })

  it('Should give a parrot code its two identifiers then its description', () => {
    expect(identificationFieldsFor('01063200')).toEqual([
      'animalIdentifierMicrochip',
      'animalIdentifierLegRing',
      'description'
    ])
  })
})

describe('#classificationsFor', () => {
  it('Should give the poultry set to a poultry, ratite or pigeon code', () => {
    expect(classificationsFor(POULTRY_DAY_OLD_CHICKS_CODE)).toEqual([
      'BROILERS',
      'GRANDPARENT',
      'LAYING_PULLETS',
      'PARENTS',
      'PURE_LINE',
      'OTHERS'
    ])
    expect(classificationsFor(OSTRICHES_CODE)).toEqual(
      classificationsFor(POULTRY_DAY_OLD_CHICKS_CODE)
    )
    expect(classificationsFor('01063910')).toEqual(
      classificationsFor(POULTRY_DAY_OLD_CHICKS_CODE)
    )
  })

  it('Should give the game-bird set, nineteen values long, to the game-bird code alone', () => {
    const gameBird = classificationsFor('01063980')
    expect(gameBird).toHaveLength(19)
    expect(gameBird).toContain('WILD_STOCKS_GAMETE')
    expect(gameBird).not.toEqual(
      classificationsFor(POULTRY_DAY_OLD_CHICKS_CODE)
    )
  })

  it('Should give no classification to a code the mapping asks none of, or does not cover', () => {
    expect(classificationsFor(CATTLE_CODE)).toEqual([])
    expect(classificationsFor(REPTILES_CODE)).toEqual([])
    expect(classificationsFor(CODE_OUTSIDE_THE_MAPPING)).toEqual([])
  })

  it('Should list exactly the codes the mapping asks a classification of', () => {
    expect([...classificationCommodityCodes()].sort()).toEqual(
      [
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
        OSTRICHES_CODE,
        '01063910',
        '01063980',
        '04071100',
        '04071911',
        '04071919'
      ].sort()
    )
  })
})

describe('#datesFor', () => {
  it('Should list exactly the codes the mapping asks a hatching date of', () => {
    expect([...hatchingDateCommodityCodes()].sort()).toEqual(
      [
        POULTRY_DAY_OLD_CHICKS_CODE,
        '01051200',
        '01051300',
        '01051400',
        '01051500',
        '01063980',
        '04071100',
        '04071911',
        '04071919'
      ].sort()
    )
  })

  it('Should list exactly the hatching-egg codes for the collection and production dates', () => {
    for (const codes of [
      collectionDateCommodityCodes(),
      productionDateCommodityCodes()
    ]) {
      expect([...codes].sort()).toEqual(
        ['04071100', '04071911', '04071919'].sort()
      )
    }
  })

  it('Should give a day-old-chick code the hatching date and a breeding code none', () => {
    expect(datesFor(POULTRY_DAY_OLD_CHICKS_CODE)).toEqual([
      'animalIdentifierHatchingDate'
    ])
    expect(datesFor(POULTRY_BREEDING_CODE)).toEqual([])
  })

  it('Should give a hatching-egg code its three dates, in the order the mapping asks them', () => {
    expect(datesFor('04071919')).toEqual([
      'animalIdentifierCollectionDate',
      'animalIdentifierProductionDate',
      'animalIdentifierHatchingDate'
    ])
  })
})

describe('the identifier allowlists', () => {
  const codeOnlyDerivations = [
    [
      'microchip',
      microchipCommodityCodes,
      'animalIdentifierMicrochip',
      [
        HORSES_CODE,
        GOAT_CODE,
        '01061410',
        '01061490',
        OTHER_LIVE_MAMMALS_CODE,
        '01063100',
        '01063200',
        OSTRICHES_CODE
      ]
    ],
    [
      'passport',
      passportCommodityCodes,
      'animalIdentifierPassport',
      [HORSES_CODE, CATTLE_CODE, OTHER_LIVE_MAMMALS_CODE]
    ],
    [
      'tattoo',
      tattooCommodityCodes,
      'animalIdentifierTattoo',
      [OTHER_LIVE_MAMMALS_CODE]
    ],
    [
      'ear tag',
      earTagCommodityCodes,
      'animalIdentifierEarTag',
      [CATTLE_CODE, SWINE_CODE, SHEEP_CODE, GOAT_CODE]
    ],
    [
      'identification number',
      identificationNumberCommodityCodes,
      'animalIdentifierIdentificationNumber',
      [CATTLE_CODE, SWINE_CODE, SHEEP_CODE, GOAT_CODE]
    ],
    [
      'flock ID',
      flockIdCommodityCodes,
      'animalIdentifierFlockId',
      [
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
        '01063980'
      ]
    ],
    [
      'leg ring',
      legRingCommodityCodes,
      'animalIdentifierLegRing',
      ['01063100', '01063200', OSTRICHES_CODE]
    ],
    [
      'mark or clip',
      markClipCommodityCodes,
      'animalIdentifierMarkClip',
      [OSTRICHES_CODE]
    ],
    [
      'unique code',
      uniqueCodeCommodityCodes,
      'animalIdentifierUniqueCode',
      [OSTRICHES_CODE]
    ]
  ]

  for (const [
    name,
    allowlist,
    identifier,
    expectedCodes
  ] of codeOnlyDerivations) {
    it(`Should list only codes that carry the ${name}`, () => {
      for (const code of allowlist()) {
        expect(identifiersFor(code)).toContain(identifier)
      }
      expect([...allowlist()].sort()).toEqual([...expectedCodes].sort())
    })
  }

  it('Should list only the horse species for the horse name, paired with 0101', () => {
    expect(horseNameCodeSpecies()).toEqual([[HORSES_CODE, 'Equus cabalus']])
    expect(identifiersFor(HORSES_CODE)).toContain('horseName')
  })

  it('Should identify once per species exactly the day-old chick, poultry flock, game-bird flock, bee, other insect and hatching-egg codes', () => {
    expect([...identifiedOncePerSpeciesCommodityCodes()].sort()).toEqual(
      [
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
        '01063980',
        '01064100',
        '01064900',
        '04071100',
        '04071911',
        '04071919'
      ].sort()
    )
  })

  it('Should identify exactly the codes that carry at least one identifier', () => {
    expect([...identifiedCommodityCodes()].sort()).toEqual(
      [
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
        '01061490',
        OTHER_LIVE_MAMMALS_CODE,
        '01063100',
        '01063200',
        OSTRICHES_CODE,
        '01063980'
      ].sort()
    )
  })

  it('Should ask no description of exactly the mapped codes whose row carries none', () => {
    expect([...codesWithNoDescription()].sort()).toEqual(
      [
        HORSES_CODE,
        CATTLE_CODE,
        SWINE_CODE,
        SHEEP_CODE,
        GOAT_CODE,
        '01061410',
        OTHER_LIVE_MAMMALS_CODE,
        '01063100'
      ].sort()
    )
  })

  it('Should ask no identification details of the hatching-egg codes as well, whose row names an identification mark instead', () => {
    expect([...codesWithNoIdentificationDetails()].sort()).toEqual(
      [
        HORSES_CODE,
        CATTLE_CODE,
        SWINE_CODE,
        SHEEP_CODE,
        GOAT_CODE,
        '01061410',
        OTHER_LIVE_MAMMALS_CODE,
        '01063100',
        '01063200',
        '04071100',
        '04071911',
        '04071919'
      ].sort()
    )
  })

  it('Should leave a code the mapping does not cover off both lists, so it keeps both free-text answers', () => {
    expect(codesWithNoDescription()).not.toContain(CODE_OUTSIDE_THE_MAPPING)
    expect(codesWithNoIdentificationDetails()).not.toContain(
      CODE_OUTSIDE_THE_MAPPING
    )
  })

  it('Should key every permanent-address species to an identified code', () => {
    for (const [code] of permanentAddressCodeSpecies()) {
      expect(identifiedCommodityCodes()).toContain(code)
    }
  })

  it('Should key the permanent-address species to 01061900 alone', () => {
    expect(permanentAddressCodeSpecies()).toEqual([
      [OTHER_LIVE_MAMMALS_CODE, 'Felis catus'],
      [OTHER_LIVE_MAMMALS_CODE, 'Canis familiaris'],
      [OTHER_LIVE_MAMMALS_CODE, 'Mustela putorius furo']
    ])
  })
})

describe('the CPH-required list', () => {
  it('Should list exactly the cattle, pig, sheep, goat and poultry codes', () => {
    expect([...cphRequiredCommodityCodes()].sort()).toEqual(
      [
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
      ].sort()
    )
  })
})

describe('#commodityDescriptionFor', () => {
  it('Should give the stub MDM description for a known CN code', () => {
    expect(commodityDescriptionFor(CATTLE_CODE)).toBe('Live bovine animals')
    expect(commodityDescriptionFor(OTHER_LIVE_MAMMALS_CODE)).toBe(
      'Other live animals'
    )
  })

  it('Should give undefined for a code the stub does not hold', () => {
    expect(commodityDescriptionFor('9999')).toBeUndefined()
  })
})

describe('#commodityNameFor', () => {
  it('Should reverse-lookup the commodity name from a CN code', () => {
    expect(commodityNameFor(CATTLE_CODE)).toBe('Cattle')
  })

  it('Should give undefined for a code with no maintained name', () => {
    expect(commodityNameFor(OTHER_LIVE_MAMMALS_CODE)).toBeUndefined()
    expect(commodityNameFor('9999')).toBeUndefined()
  })
})
