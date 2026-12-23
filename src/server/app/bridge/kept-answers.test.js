import { describe, it, expect } from 'vitest'
import {
  completeNotification,
  obligationNamesKeptOnCopy
} from '../engine/test-support.js'
import { assembleFulfilments } from './assemble-fulfilments.js'
import { purgeFulfilments } from './purge.js'
import { obligationByName } from '../model/obligations/manifest.js'
import { keptFulfilmentsFrom } from './kept-answers.js'

const idsOf = (...names) => names.map((name) => obligationByName(name).id)

const keptIds = new Set(idsOf(...obligationNamesKeptOnCopy))

const sourceFulfilments = (answers = {}) =>
  purgeFulfilments(
    assembleFulfilments({ ...completeNotification(), ...answers })
  ).fulfilments

const expectExactlyTheKeptAnswersOf = (source) => {
  const expectedIds = Object.keys(source).filter((id) => keptIds.has(id))

  const kept = keptFulfilmentsFrom(source)

  expect(Object.keys(kept).sort()).toEqual(expectedIds.sort())
  for (const id of expectedIds) {
    expect(kept[id]).toEqual(source[id])
  }
}

describe('#keptFulfilmentsFrom', () => {
  it('Should keep exactly the kept answers a complete source holds, each at its source value, losing none to the purge', () => {
    expectExactlyTheKeptAnswersOf(sourceFulfilments())
  })

  it("Should keep a Canary Islands source's country of origin subdivision and exactly its kept answers", () => {
    const source = sourceFulfilments({
      countryOfOrigin: 'ES',
      countryOfOriginSubdivisionCode: 'ES-CN'
    })
    const [subdivisionId] = idsOf('countryOfOriginSubdivisionCode')
    expect(source[subdivisionId]).toBe('ES-CN')

    expectExactlyTheKeptAnswersOf(source)
  })

  it("Should keep a temporary-admission source's main import reason and exactly its kept answers, without its exit date or port of exit", () => {
    const source = sourceFulfilments({
      reasonForImport: 'temporaryAdmissionHorses',
      exitDate: { day: '20', month: '12', year: '2026' },
      portOfExit: 'GB DVR'
    })
    expect(Object.keys(source)).toEqual(
      expect.arrayContaining(idsOf('reasonForImport', 'exitDate', 'portOfExit'))
    )

    expectExactlyTheKeptAnswersOf(source)
  })

  it("Should keep a transit source's main import reason and exactly its kept answers, without its destination country or port of exit", () => {
    const source = sourceFulfilments({
      reasonForImport: 'transit',
      portOfExit: 'GB DVR',
      destinationCountry: 'IE'
    })
    expect(Object.keys(source)).toEqual(
      expect.arrayContaining(
        idsOf('reasonForImport', 'destinationCountry', 'portOfExit')
      )
    )

    expectExactlyTheKeptAnswersOf(source)
  })
})
