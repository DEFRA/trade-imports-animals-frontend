import { pagePath } from '../../../../../shared/paths.js'
import { SET_ID } from '../../../set.js'
import { beforeAll, describe, expect, it } from 'vitest'

import { dispatchPages } from '../features/index.js'
import { completeNotification } from '../../../../../engine/test-support.js'
import { makeScope } from '../../../../../engine/index.js'
import { evaluateAnswers } from '../../../../../bridge/evaluation.js'
import {
  FULFILLED,
  IN_PROGRESS,
  NA,
  NOT_STARTED,
  OPTIONAL
} from '../../../../../bridge/status/index.js'
import { buildDispatch } from '../../../../../flow/dispatch.js'
import { answerSections, sections } from './flow.js'
import {
  readyForCheckYourAnswers,
  sectionStatus
} from '../../../../../flow/section-status.js'
import { rowEntry } from '../../../../../flow/navigation.js'
import { sectionGatePasses } from '../../../../../flow/gates.js'
import { rowStatus, taskRowById, taskRows } from './task-rows.js'
import {
  BOS_TAURUS_ROW,
  EQUUS_CABALUS_ROW,
  FELIS_CATUS_ROW,
  GALLUS_GALLUS_ROW,
  PHASIANUS_ROW,
  POULTRY_DAY_OLD_CHICKS_CODE,
  REPTILES_CODE,
  SERPENTES_ROW
} from '../features/commodities/search/test-support.js'
import { petConsignmentSeed } from '../test-support.js'
import {
  cattleLine,
  chickenFlockLine,
  lineWithRecords,
  withOriginSaved
} from '../../../test-support.js'

const happyPath = completeNotification()

const statusIn = (rowId, answers) => {
  const evaluation = evaluateAnswers(answers)
  return rowStatus(
    taskRowById(rowId),
    answers,
    makeScope(answers).inScope,
    evaluation
  )
}

const unlocked = {
  countryOfOrigin: 'FR',
  commodityLines: [{ commodityCode: FELIS_CATUS_ROW.commodityCode }]
}

beforeAll(() => {
  buildDispatch(SET_ID, dispatchPages)
})

describe('#rowStatus — one status per hub task row', () => {
  it('Should walk the origin row through Not yet started, In progress and Completed', () => {
    expect(statusIn('origin', {})).toBe(NOT_STARTED)
    expect(statusIn('origin', { internalReferenceNumber: 'Ref1' })).toBe(
      IN_PROGRESS
    )
    expect(
      statusIn('origin', {
        countryOfOrigin: 'FR',
        regionOfOriginCodeRequirement: 'no'
      })
    ).toBe(FULFILLED)
  })

  it('Should complete the origin row only once a country is chosen and the region question is answered, with a code under Yes', () => {
    expect(statusIn('origin', { countryOfOrigin: 'FR' })).toBe(IN_PROGRESS)
    expect(
      statusIn('origin', {
        countryOfOrigin: 'FR',
        regionOfOriginCodeRequirement: 'yes'
      })
    ).toBe(IN_PROGRESS)
    expect(
      statusIn('origin', {
        countryOfOrigin: 'FR',
        regionOfOriginCodeRequirement: 'no'
      })
    ).toBe(FULFILLED)
    expect(
      statusIn('origin', {
        countryOfOrigin: 'FR',
        regionOfOriginCodeRequirement: 'yes',
        regionOfOriginCode: 'FR-75'
      })
    ).toBe(FULFILLED)
  })

  it('Should walk the import-reason row through Not yet started, In progress and Completed for the reasons that open a reveal', () => {
    expect(statusIn('importReason', unlocked)).toBe(NOT_STARTED)
    expect(
      statusIn('importReason', { ...unlocked, reasonForImport: 'transit' })
    ).toBe(IN_PROGRESS)
    expect(
      statusIn('importReason', {
        ...unlocked,
        reasonForImport: 'transit',
        destinationCountry: 'IE',
        portOfExit: 'GB DVR'
      })
    ).toBe(FULFILLED)
    expect(
      statusIn('importReason', {
        ...unlocked,
        reasonForImport: 'temporaryAdmissionHorses',
        portOfExit: 'GB DVR'
      })
    ).toBe(IN_PROGRESS)
    expect(
      statusIn('importReason', {
        ...unlocked,
        reasonForImport: 'temporaryAdmissionHorses',
        portOfExit: 'GB DVR',
        exitDate: { day: '20', month: '12', year: '2026' }
      })
    ).toBe(FULFILLED)
  })

  it('Should walk the arrival-details row from Not started through In progress to Fulfilled across its five collects', () => {
    expect(statusIn('arrivalDetails', unlocked)).toBe(NOT_STARTED)
    expect(
      statusIn('arrivalDetails', { ...unlocked, portOfEntry: 'GB ABD' })
    ).toBe(IN_PROGRESS)
    expect(
      statusIn('arrivalDetails', {
        ...unlocked,
        portOfEntry: 'GB ABD',
        arrivalDateAtPort: { day: '1', month: '2', year: '2026' },
        meansOfTransport: 'AIRPLANE',
        transportIdentification: 'FR-892-LK',
        transportDocumentReference: 'CMR-1'
      })
    ).toBe(FULFILLED)
  })

  it('Should aggregate the transporter row over the three answers the list declares, following the type into scope', () => {
    expect(statusIn('transporter', unlocked)).toBe(NOT_STARTED)
    expect(
      statusIn('transporter', { ...unlocked, transporterType: 'Commercial' })
    ).toBe(IN_PROGRESS)
    expect(
      statusIn('transporter', {
        ...unlocked,
        transporterType: 'Commercial',
        commercialTransporter: { name: 'García SL' }
      })
    ).toBe(FULFILLED)
    expect(
      statusIn('transporter', { ...unlocked, transporterType: 'Private' })
    ).toBe(IN_PROGRESS)
    expect(
      statusIn('transporter', {
        ...unlocked,
        transporterType: 'Private',
        privateTransporter: { name: 'Jean Dupont' }
      })
    ).toBe(FULFILLED)
  })

  it('Should walk the additional-details row through Not yet started, In progress and Completed on its own two answers, with no import reason saved', () => {
    const seed = {
      countryOfOrigin: 'FR',
      commodityLines: [{ commodityCode: BOS_TAURUS_ROW.commodityCode }]
    }
    expect(statusIn('additionalDetails', seed)).toBe(NOT_STARTED)
    expect(
      statusIn('additionalDetails', {
        ...seed,
        animalsCertifiedFor: 'slaughter'
      })
    ).toBe(IN_PROGRESS)
    expect(
      statusIn('additionalDetails', {
        ...seed,
        animalsCertifiedFor: 'slaughter',
        containsUnweanedAnimals: 'no'
      })
    ).toBe(FULFILLED)
  })

  it('Should keep the documents row Optional until an entry starts, In progress while one is partial, Completed when full', () => {
    expect(statusIn('documents', unlocked)).toBe(OPTIONAL)
    expect(
      statusIn('documents', {
        ...unlocked,
        documents: [{ accompanyingDocumentType: 'ITAHC' }]
      })
    ).toBe(IN_PROGRESS)
    expect(
      statusIn('documents', { ...unlocked, documents: happyPath.documents })
    ).toBe(FULFILLED)
  })
})

describe('#rowStatus — the commodities/details/identification facet split of commodityLines', () => {
  it('Should read Not yet started on the commodities and details rows while no line exists', () => {
    expect(statusIn('commodities', {})).toBe(NOT_STARTED)
    expect(statusIn('consignmentDetails', {})).toBe(NOT_STARTED)
  })

  it('Should complete the commodities row on the selection while the details row still owes the numbers', () => {
    const answers = {
      commodityLines: [
        {
          ...BOS_TAURUS_ROW
        }
      ]
    }
    expect(statusIn('commodities', answers)).toBe(FULFILLED)
    expect(statusIn('consignmentDetails', answers)).toBe(NOT_STARTED)
  })

  it('Should complete the details row on the numbers alone, leaving the commodities row In progress', () => {
    const answers = {
      commodityLines: [
        {
          commodityCode: BOS_TAURUS_ROW.commodityCode,
          numberOfPackages: '5',
          numberOfAnimalsQuantity: '25'
        }
      ]
    }
    expect(statusIn('consignmentDetails', answers)).toBe(FULFILLED)
    expect(statusIn('commodities', answers)).toBe(IN_PROGRESS)
  })

  it('Should hold the details row In progress while a second line still owes its animal count', () => {
    const answers = {
      commodityLines: [
        {
          ...BOS_TAURUS_ROW,
          numberOfAnimalsQuantity: '25'
        },
        {
          ...EQUUS_CABALUS_ROW
        }
      ]
    }
    expect(statusIn('commodities', answers)).toBe(FULFILLED)
    expect(statusIn('consignmentDetails', answers)).toBe(IN_PROGRESS)
  })

  it('Should complete the commodities and details rows on line data alone and leave the identification row Not yet started on a single species with no record', () => {
    const answers = {
      commodityLines: [
        {
          ...BOS_TAURUS_ROW,
          numberOfPackages: '5',
          numberOfAnimalsQuantity: '25'
        }
      ]
    }
    expect(statusIn('commodities', answers)).toBe(FULFILLED)
    expect(statusIn('consignmentDetails', answers)).toBe(FULFILLED)
    expect(statusIn('animalIdentification', answers)).toBe(NOT_STARTED)
  })

  it('Should leave the identification row Not yet started while a second species owes its first identifier', () => {
    const answers = {
      commodityLines: [
        {
          ...BOS_TAURUS_ROW,
          numberOfPackages: '5',
          numberOfAnimalsQuantity: '25'
        },
        {
          ...EQUUS_CABALUS_ROW,
          numberOfPackages: '3',
          numberOfAnimalsQuantity: '4'
        }
      ]
    }
    expect(statusIn('commodities', answers)).toBe(FULFILLED)
    expect(statusIn('animalIdentification', answers)).toBe(NOT_STARTED)
  })

  it('Should complete the identification row on identifiers and its animal count, leaving commodities In progress', () => {
    const answers = {
      commodityLines: [
        {
          commodityCode: BOS_TAURUS_ROW.commodityCode,
          numberOfAnimalsQuantity: '1',
          animalIdentifiers: [{ animalIdentifierEarTag: 'UK123456789012' }]
        }
      ]
    }
    expect(statusIn('animalIdentification', answers)).toBe(FULFILLED)
    expect(statusIn('commodities', answers)).toBe(IN_PROGRESS)
  })

  it('Should hold the identification row In progress while any line still owes its at-least-one identifier', () => {
    const answers = {
      commodityLines: [
        {
          commodityCode: BOS_TAURUS_ROW.commodityCode,
          animalIdentifiers: [{ animalIdentifierEarTag: 'UK123456789012' }]
        },
        { commodityCode: EQUUS_CABALUS_ROW.commodityCode }
      ]
    }
    expect(statusIn('animalIdentification', answers)).toBe(IN_PROGRESS)
  })

  it('Should hold the identification row In progress while a line whose commodity has no typed identifier of its own holds no record', () => {
    const answers = {
      commodityLines: [
        {
          commodityCode: BOS_TAURUS_ROW.commodityCode,
          numberOfAnimalsQuantity: '1',
          animalIdentifiers: [{ animalIdentifierEarTag: 'UK123456789012' }]
        },
        { commodityCode: REPTILES_CODE }
      ]
    }
    expect(statusIn('animalIdentification', answers)).toBe(IN_PROGRESS)
  })

  it('Should resolve the enclosing-commodity activations through the facet (a Cat identifier owes its permanent address)', () => {
    const catLine = (identifier) => ({
      commodityLines: [
        {
          ...FELIS_CATUS_ROW,
          numberOfAnimalsQuantity: '1',
          animalIdentifiers: [identifier]
        }
      ]
    })
    expect(
      statusIn(
        'animalIdentification',
        catLine({ animalIdentifierPassport: 'UK123456789' })
      )
    ).toBe(IN_PROGRESS)
    expect(
      statusIn(
        'animalIdentification',
        catLine({
          animalIdentifierPassport: 'UK123456789',
          permanentAddress: { name: 'Pet Owner' }
        })
      )
    ).toBe(FULFILLED)
  })
})

describe('#rowStatus — the conditional animal-identification row', () => {
  it('Should be Not applicable (absent) on a notification with no commodity', () => {
    expect(statusIn('animalIdentification', {})).toBe(NA)
    expect(statusIn('animalIdentification', { countryOfOrigin: 'FR' })).toBe(NA)
  })

  it('Should read other than Completed for a poultry line with no animal count, now that poultry carries an identifier', () => {
    expect(
      statusIn('animalIdentification', {
        countryOfOrigin: 'FR',
        commodityLines: [{ commodityCode: POULTRY_DAY_OLD_CHICKS_CODE }]
      })
    ).not.toBe(FULFILLED)
  })

  it('Should read Not yet started for a consignment whose only commodity declares no typed identifier of its own and holds no record', () => {
    expect(
      statusIn('animalIdentification', {
        countryOfOrigin: 'FR',
        commodityLines: [{ commodityCode: REPTILES_CODE }]
      })
    ).toBe(NOT_STARTED)
  })

  it('Should read other than Completed for a Bos taurus line whose identifier is given but whose animal count is not', () => {
    expect(
      statusIn('animalIdentification', {
        countryOfOrigin: 'FR',
        commodityLines: [
          {
            ...BOS_TAURUS_ROW,
            animalIdentifiers: [{ animalIdentifierEarTag: 'UK123456789012' }]
          }
        ]
      })
    ).not.toBe(FULFILLED)
  })

  it('Should mark the animal-identification row conditional', () => {
    expect(taskRowById('animalIdentification').conditional).toBe(true)
  })
})

describe('#rowStatus — the identification row asks a record per animal, or one per species for a commodity identified once per species', () => {
  const identificationStatusOf = (...lines) =>
    statusIn('animalIdentification', withOriginSaved({ commodityLines: lines }))

  const flockRecord = { animalIdentifierFlockId: 'FLOCK1' }

  it.each([
    [IN_PROGRESS, 3, 1],
    [FULFILLED, 3, 3],
    [FULFILLED, 2, 3]
  ])(
    'Should read the identification row %s for a cattle line declaring %s animals and holding %s ear-tagged records',
    (expected, animals, earTags) => {
      expect(identificationStatusOf(cattleLine({ animals, earTags }))).toBe(
        expected
      )
    }
  )

  it('Should read the identification row Not yet started for a single cattle line of 1 animal holding no record', () => {
    expect(identificationStatusOf(cattleLine({ animals: 1, earTags: 0 }))).toBe(
      NOT_STARTED
    )
  })

  it.each([
    [IN_PROGRESS, 1],
    [FULFILLED, 2]
  ])(
    'Should read the identification row %s for a snake line of 2 animals holding %s records with a description',
    (expected, recordCount) => {
      expect(
        identificationStatusOf(
          lineWithRecords(SERPENTES_ROW, {
            animals: 2,
            records: Array.from({ length: recordCount }, () => ({
              description: 'Banded'
            }))
          })
        )
      ).toBe(expected)
    }
  )

  it.each([
    [FULFILLED, 1],
    [NOT_STARTED, 0]
  ])(
    'Should read the identification row %s for a chicken line of 500 holding %s flock records',
    (expected, flockIds) => {
      expect(
        identificationStatusOf(chickenFlockLine({ animals: 500, flockIds }))
      ).toBe(expected)
    }
  )

  it('Should read the identification row In progress for two game-bird species lines when only one holds a record', () => {
    expect(
      identificationStatusOf(
        lineWithRecords(PHASIANUS_ROW, { animals: 20, records: [flockRecord] }),
        lineWithRecords(
          { ...PHASIANUS_ROW, speciesLatinName: 'Alectoris spp.' },
          { animals: 30, records: [] }
        )
      )
    ).toBe(IN_PROGRESS)
  })

  it('Should read the identification row In progress for a chicken line whose one record holds only a classification and a hatching date', () => {
    expect(
      identificationStatusOf(
        lineWithRecords(GALLUS_GALLUS_ROW, {
          animals: 500,
          records: [
            {
              animalIdentifierClassification: 'LAYING_PULLETS',
              animalIdentifierHatchingDate: {
                day: '27',
                month: '3',
                year: '2026'
              }
            }
          ]
        })
      )
    ).toBe(IN_PROGRESS)
  })
})

describe('#rowStatus — the conditional transit-countries row', () => {
  it('Should be Not applicable (absent) while the means of transport is not overland', () => {
    expect(statusIn('transitCountries', unlocked)).toBe(NA)
    expect(
      statusIn('transitCountries', {
        ...unlocked,
        meansOfTransport: 'AIRPLANE'
      })
    ).toBe(NA)
  })

  it('Should appear as Optional for each overland means and complete once countries are added', () => {
    for (const means of ['RAILWAY', 'ROAD_VEHICLE']) {
      expect(
        statusIn('transitCountries', {
          ...unlocked,
          meansOfTransport: means
        })
      ).toBe(OPTIONAL)
    }
    expect(
      statusIn('transitCountries', {
        ...unlocked,
        meansOfTransport: 'ROAD_VEHICLE',
        transitedCountries: ['FR', 'BE']
      })
    ).toBe(FULFILLED)
  })
})

describe('#rowStatus — the addresses row owes a permanent address for every animal that needs one', () => {
  const partyAnswers = {
    consignor: happyPath.consignor,
    placeOfDestination: happyPath.placeOfDestination,
    placeOfOrigin: happyPath.placeOfOrigin,
    consignee: happyPath.consignee,
    importer: happyPath.importer
  }

  it('Should hold the addresses row In progress while an identified animal that needs a permanent address has none', () => {
    const { commodityLines } = petConsignmentSeed({
      row: FELIS_CATUS_ROW,
      units: [{ animalIdentifierMicrochip: 'MICROCHIP-1' }]
    })

    expect(statusIn('addresses', { ...partyAnswers, commodityLines })).toBe(
      IN_PROGRESS
    )
  })

  it('Should complete the addresses row once every such animal has a permanent address', () => {
    const { commodityLines } = petConsignmentSeed({
      row: FELIS_CATUS_ROW,
      units: [
        {
          animalIdentifierMicrochip: 'MICROCHIP-1',
          permanentAddressOrigin: 'newAddress',
          permanentAddress: { name: 'Pet Owner' }
        }
      ]
    })

    expect(statusIn('addresses', { ...partyAnswers, commodityLines })).toBe(
      FULFILLED
    )
  })

  it('Should hold the addresses row to its parties and CPH number for a consignment the page asks no permanent address of', () => {
    const answers = { ...partyAnswers, commodityLines: [BOS_TAURUS_ROW] }

    expect(statusIn('addresses', answers)).toBe(IN_PROGRESS)
    expect(
      statusIn('addresses', {
        ...answers,
        countyParishHoldingCph: happyPath.countyParishHoldingCph
      })
    ).toBe(FULFILLED)
  })

  it('Should complete the addresses row on its parties alone when a line needing a permanent address has an animal count but no animal identified', () => {
    const { commodityLines } = petConsignmentSeed({
      row: FELIS_CATUS_ROW,
      units: [],
      numberOfAnimalsQuantity: 2
    })

    expect(statusIn('addresses', { ...partyAnswers, commodityLines })).toBe(
      FULFILLED
    )
  })
})

describe('#rowEntry — every row opens on a page, in any order', () => {
  const entryOf = (row, answers) =>
    rowEntry(row, makeScope(answers), 'journey-1')

  it('Should give every row a page of its own to open on a blank journey — never the hub', () => {
    for (const row of taskRows) {
      expect(entryOf(row, {}), `${row.id} has no way in`).toBe(
        pagePath('journey-1', row.pages[0].slug)
      )
    }
  })

  it('Should still open every row once the origin and a commodity line are answered', () => {
    for (const row of taskRows) {
      expect(entryOf(row, unlocked)).not.toBe('/notifications/journey-1')
    }
  })

  it('Should enter a row at its first gate-passing page', () => {
    const scope = makeScope(unlocked)
    expect(rowEntry(taskRowById('commodities'), scope, 'journey-1')).toMatch(
      /\/commodities$/
    )
    expect(
      rowEntry(taskRowById('consignmentDetails'), scope, 'journey-1')
    ).toMatch(/\/consignment-details$/)
    expect(rowEntry(taskRowById('arrivalDetails'), scope, 'journey-1')).toMatch(
      /\/port-of-entry$/
    )
    expect(rowEntry(taskRowById('transporter'), scope, 'journey-1')).toMatch(
      /\/transporters$/
    )
    expect(rowEntry(taskRowById('addresses'), scope, 'journey-1')).toMatch(
      /\/addresses$/
    )
  })
})

describe('submit-readiness equivalence — the row roll-up and the section roll-up admit the same journeys', () => {
  const PASSING = [FULFILLED, NA, OPTIONAL]
  const sectionRollUp = (answers, inScope, evaluation) =>
    answerSections.every((section) =>
      PASSING.includes(sectionStatus(section, answers, inScope, evaluation))
    )

  const horseLine = {
    ...EQUUS_CABALUS_ROW,
    numberOfPackages: '3',
    numberOfAnimalsQuantity: '1'
  }

  const transitExit = {
    reasonForImport: 'transit',
    destinationCountry: 'IE',
    portOfExit: 'GB DVR'
  }
  const temporaryAdmissionExit = {
    reasonForImport: 'temporaryAdmissionHorses',
    portOfExit: 'GB DVR',
    exitDate: { day: '20', month: '12', year: '2026' }
  }

  const submittable = {
    'the happy path': happyPath,
    'the happy path for transit with its destination country and port of exit':
      { ...happyPath, ...transitExit },
    'the happy path for transhipment with its destination country': {
      ...happyPath,
      reasonForImport: 'transhipmentOrOnwardTravel',
      destinationCountry: 'IE'
    },
    'the happy path for temporary admission with its port of exit and exit date':
      { ...happyPath, ...temporaryAdmissionExit },
    'the happy path by air (the conditional transit row is Not applicable)': {
      ...happyPath,
      meansOfTransport: 'AIRPLANE',
      transitedCountries: []
    },
    'the happy path with a private transporter': {
      ...happyPath,
      transporterType: 'Private',
      commercialTransporter: null
    },
    'the happy path leaving transit countries empty': {
      ...happyPath,
      transitedCountries: []
    },
    'two identified species carrying one identifier per animal': {
      ...happyPath,
      commodityLines: [
        ...happyPath.commodityLines,
        { ...horseLine, animalIdentifiers: [{ horseName: 'Shergar' }] }
      ]
    },
    'the happy path holding more identified records than the animals it declares':
      {
        ...happyPath,
        commodityLines: [
          {
            ...happyPath.commodityLines[0],
            animalIdentifiers: [
              ...happyPath.commodityLines[0].animalIdentifiers,
              { animalIdentifierEarTag: 'UK2' }
            ]
          }
        ]
      },
    'the happy path with a chicken line of 500 holding one flock record': {
      ...happyPath,
      commodityLines: [
        ...happyPath.commodityLines,
        {
          ...chickenFlockLine({ animals: 500, flockIds: 1 }),
          numberOfPackages: '2'
        }
      ]
    }
  }

  const notSubmittable = {
    'a blank journey': {},
    'an origin-only journey': { countryOfOrigin: 'FR' },
    'an unlocked skeleton journey': unlocked,
    'the happy path without a reason': { ...happyPath, reasonForImport: '' },
    'the happy path for temporary admission without an exit date': {
      ...happyPath,
      reasonForImport: 'temporaryAdmissionHorses',
      portOfExit: 'GB DVR'
    },
    'the happy path without certified-for': {
      ...happyPath,
      animalsCertifiedFor: ''
    },
    'the happy path for the internal market without its purpose': {
      ...happyPath,
      purposeInInternalMarket: ''
    },
    'the happy path for transit without its destination country': {
      ...happyPath,
      ...transitExit,
      destinationCountry: ''
    },
    'the happy path for transit without its port of exit': {
      ...happyPath,
      ...transitExit,
      portOfExit: ''
    },
    'the happy path for transhipment without its destination country': {
      ...happyPath,
      reasonForImport: 'transhipmentOrOnwardTravel',
      destinationCountry: ''
    },
    'the happy path for temporary admission without its port of exit': {
      ...happyPath,
      ...temporaryAdmissionExit,
      portOfExit: ''
    },
    'the happy path without the unweaned answer on a cattle line': {
      ...happyPath,
      containsUnweanedAnimals: ''
    },
    'the happy path without the species': {
      ...happyPath,
      commodityLines: [{ ...happyPath.commodityLines[0], speciesLatinName: '' }]
    },
    'the happy path with a partial document': {
      ...happyPath,
      documents: [{ accompanyingDocumentType: 'ITAHC' }]
    },
    'the happy path without an importer': { ...happyPath, importer: null },
    'a second identified species carrying no identifier': {
      ...happyPath,
      commodityLines: [...happyPath.commodityLines, horseLine]
    },
    'the happy path without identifiers on its single species': {
      ...happyPath,
      commodityLines: [
        { ...happyPath.commodityLines[0], animalIdentifiers: [] }
      ]
    },
    'the happy path declaring more animals than it identifies': {
      ...happyPath,
      commodityLines: [
        { ...happyPath.commodityLines[0], numberOfAnimalsQuantity: '2' }
      ]
    },
    'the happy path with a chicken line of 500 holding no record': {
      ...happyPath,
      commodityLines: [
        ...happyPath.commodityLines,
        {
          ...chickenFlockLine({ animals: 500, flockIds: 0 }),
          numberOfPackages: '2'
        }
      ]
    }
  }

  it.each(Object.entries({ ...submittable, ...notSubmittable }))(
    'Should agree with the section roll-up for %s',
    (_label, answers) => {
      const { inScope } = makeScope(answers)
      const evaluation = evaluateAnswers(answers)
      expect(readyForCheckYourAnswers(answers, inScope, evaluation)).toBe(
        sectionRollUp(answers, inScope, evaluation)
      )
    }
  )

  it.each(Object.entries(submittable))(
    'Should hold %s submittable',
    (_label, answers) => {
      const { inScope } = makeScope(answers)
      expect(
        readyForCheckYourAnswers(answers, inScope, evaluateAnswers(answers))
      ).toBe(true)
    }
  )

  it.each(Object.entries(notSubmittable))(
    'Should hold %s not submittable',
    (_label, answers) => {
      const { inScope } = makeScope(answers)
      expect(
        readyForCheckYourAnswers(answers, inScope, evaluateAnswers(answers))
      ).toBe(false)
    }
  )

  it('Should gate the review section on the row roll-up', () => {
    const review = sections.find((section) => section.id === 'review')
    expect(sectionGatePasses(review, makeScope({}))).toBe(false)
    expect(sectionGatePasses(review, makeScope(happyPath))).toBe(true)
  })
})
