import { SET_ID } from '../../../set.js'
import { beforeAll, describe, expect, it } from 'vitest'

import { SYSTEM_POPULATED } from '../../../../../bridge/obligation-source.js'
import { makeScope } from '../../../../../engine/index.js'
import { dispatchPages } from '../features/index.js'
import {
  buildDispatch,
  pageOfObligation
} from '../../../../../flow/dispatch.js'
import { simulateJourney } from '../../../../../analysis/simulate.js'
import {
  proveFlowReachability,
  proveScopeCompleteness,
  REASON_NO_OWNING_PAGE,
  REASON_UNREACHABLE_IN_SCOPE
} from '../../../../../analysis/flow-reachability/index.js'
import { enumerateAnswerStates } from './reachability-fixtures/enumerate-answer-states.js'
import { enumerateScopeStates } from './reachability-fixtures/scope-states.js'
import { seedVariants, submitReadySeed } from './reachability-fixtures/seeds.js'

const answerStates = enumerateAnswerStates()

// The two FLOW-level checks layered on top of the graph prover: every
// in-scope obligation has an owning page (`no-owning-page`) and that page is
// reachable through the flow gates in the state that scopes it
// (`owning-page-unreachable-in-scope`).

describe('#proveFlowReachability', () => {
  beforeAll(() => {
    buildDispatch(SET_ID, dispatchPages)
  })

  it('Should enumerate a small finite scope space', () => {
    expect(enumerateScopeStates()).toHaveLength(48)
  })

  // Exhaustive proof over all enumerated answer states — given enough time
  // this always terminates correctly; 60s covers even resource-starved CI.
  it('Should prove no in-scope obligation is ever page-unreachable', () => {
    expect(proveFlowReachability({ answerStates })).toEqual([])
  }, 60_000)

  it('Should have teeth — reporting dead ends when pages go unreachable', () => {
    // Only origin + commodities survive; every in-scope obligation owned by
    // any other page becomes an owning-page-unreachable-in-scope dead end.
    const pagesFor = () => ['origin', 'commodities']
    const problems = proveFlowReachability({ answerStates, pagesFor })
    expect(problems.length).toBeGreaterThan(0)
    expect(
      problems.every(
        (problem) => problem.reason === REASON_UNREACHABLE_IN_SCOPE
      )
    ).toBe(true)
    const deadObligations = problems.map((problem) => problem.obligation)
    expect(deadObligations).toContain('transporterType')
    expect(deadObligations).not.toContain('commodityLines')
  }, 60_000)

  it('Should have teeth at depth — biting when the commodities page is dropped', () => {
    // Every in-scope obligation the commodities page owns must be reported as a
    // dead end once that page is removed from the reachable set. Self-calibrated
    // from the real scope so the assertion tracks the manifest, not a literal.
    const commodityKeys = [...makeScope(submitReadySeed).inScope].filter(
      (key) =>
        pageOfObligation(key) === 'commodities' &&
        !SYSTEM_POPULATED.has(
          key
            .replace(/\[\d+\]/g, '')
            .split('.')
            .pop()
        )
    )
    expect(commodityKeys.length).toBeGreaterThan(0)
    const pagesFor = (answers) =>
      simulateJourney(answers).filter((pageId) => pageId !== 'commodities')
    const deadEnds = proveFlowReachability({ answerStates, pagesFor })
      .filter((problem) => problem.reason === REASON_UNREACHABLE_IN_SCOPE)
      .map((problem) => problem.obligation)
    for (const key of commodityKeys) {
      expect(deadEnds).toContain(key)
    }
  }, 60_000)

  it('Should report no-owning-page when an in-scope obligation has no page', () => {
    // Inject a scope carrying an obligation dispatch never indexed. pageOfObl
    // returns undefined → the no-owning-page branch fires.
    const scopeFor = () => ({ inScope: new Set(['obligationWithNoPage']) })
    const problems = proveFlowReachability({
      answerStates,
      scopeFor,
      pagesFor: () => []
    })
    expect(problems).toEqual([
      { obligation: 'obligationWithNoPage', reason: REASON_NO_OWNING_PAGE }
    ])
  })

  // Exhaustive completeness proof — same rationale as the reachability proof above.
  it('Should put every manifest obligation in scope under some enumerated state', () => {
    // The completeness half of the prover: a manifest obligation the seed
    // variants never scope would dodge proveFlowReachability silently — a
    // new model addition whose gate values are missing from the seeds turns
    // this red instead.
    expect(proveScopeCompleteness({ answerStates })).toEqual([])
  }, 60_000)

  it('Should have teeth — reporting obligations no enumerated state scopes', () => {
    // Freeze the scope to a single obligation: everything else in the
    // manifest (bar SYSTEM_POPULATED) must be reported as never-scoped.
    const scopeFor = () => ({ inScope: new Set(['countryOfOrigin']) })
    const neverScoped = proveScopeCompleteness({ answerStates, scopeFor })
    expect(neverScoped).not.toContain('countryOfOrigin')
    expect(neverScoped).toContain('horseName')
    expect(neverScoped).toContain('permanentAddress')
    expect(neverScoped).toContain('accompanyingDocumentReference')
  })

  it('Should cover the base seed gaps through the seed variants', () => {
    // The specific obligations the base Cow-line seed cannot scope: the
    // 0101-gated horse name, the 01061900-gated permanent address and the
    // per-document dependants (typed document record). Each must be scoped
    // by at least one variant × state — this pins the variants to their
    // purpose.
    const scopedNames = new Set()
    for (const { answers } of seedVariants()) {
      for (const state of enumerateScopeStates()) {
        const overlay = Object.fromEntries(
          Object.entries(state).filter(([, value]) => value !== '')
        )
        const merged = { ...answers, ...overlay }
        for (const key of makeScope(merged).inScope) {
          scopedNames.add(
            key
              .replace(/\[\d+\]/g, '')
              .split('.')
              .pop()
          )
        }
      }
    }
    for (const name of [
      'horseName',
      'permanentAddress',
      'accompanyingDocumentType',
      'accompanyingDocumentAttachmentType',
      'accompanyingDocumentReference',
      'accompanyingDocumentDateOfIssue'
    ]) {
      expect(scopedNames).toContain(name)
    }
  })

  it('Should scope the two free-text fallback identifiers but no typed identifier on the unidentified-line variant', () => {
    const { answers } = seedVariants().find(
      (variant) => variant.id === 'unidentified-line'
    )
    const scopedNames = new Set()
    for (const state of enumerateScopeStates()) {
      const overlay = Object.fromEntries(
        Object.entries(state).filter(([, value]) => value !== '')
      )
      for (const key of makeScope({ ...answers, ...overlay }).inScope) {
        scopedNames.add(
          key
            .replace(/\[\d+\]/g, '')
            .split('.')
            .pop()
        )
      }
    }
    for (const name of [
      'animalIdentifierMicrochip',
      'animalIdentifierPassport',
      'animalIdentifierTattoo',
      'animalIdentifierEarTag',
      'horseName',
      'permanentAddress'
    ]) {
      expect(scopedNames).not.toContain(name)
    }
    for (const name of ['identificationDetails', 'description']) {
      expect(scopedNames).toContain(name)
    }
  })
})
