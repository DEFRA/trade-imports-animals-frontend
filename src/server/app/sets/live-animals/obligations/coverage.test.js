import { describe, it, expect } from 'vitest'
import { keptOnCopy, clearedOnCopy, obligations } from './index.js'
import { obligationMetadata } from '../../../model/obligations/helpers/index.js'

const MAX_WITHIN_CHAIN_DEPTH = 100

const duplicatesOf = (items, keyFn) => {
  const counts = new Map()
  for (const item of items) {
    const key = keyFn(item)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return [...counts.entries()]
    .filter(([, count]) => count > 1)
    .map(([key, count]) => `${key} (×${count})`)
}

const withinChainProblem = (obligation) => {
  const seen = new Set()
  let cur = obligation.within
  let depth = 0
  while (cur) {
    if (seen.has(cur.id)) {
      return `${obligation.name} → cycle at ${cur.name}`
    }
    seen.add(cur.id)
    cur = cur.within
    depth += 1
    if (depth > MAX_WITHIN_CHAIN_DEPTH) {
      return `${obligation.name} → chain deeper than ${MAX_WITHIN_CHAIN_DEPTH} (likely cycle)`
    }
  }
  return null
}

describe('structural integrity — no cycles in `within` references', () => {
  it('every obligation has a within-chain that terminates in null', () => {
    const problems = obligations
      .map(withinChainProblem)
      .filter((problem) => problem !== null)
    expect(problems).toEqual([])
  })
})

describe('uniqueness — every obligation has a distinct id and name', () => {
  it('has no duplicate ids in the manifest', () => {
    expect(duplicatesOf(obligations, (obligation) => obligation.id)).toEqual([])
  })

  it('has no duplicate names in the manifest', () => {
    expect(duplicatesOf(obligations, (obligation) => obligation.name)).toEqual(
      []
    )
  })
})

describe('system-populated fields declared but not presented', () => {
  it('poApprovedReferenceNumber is on the manifest', () => {
    const names = obligations.map((o) => o.name)
    expect(names).toContain('poApprovedReferenceNumber')
  })

  it('is declared mandatory with no applyTo', () => {
    const po = obligations.find((o) => o.name === 'poApprovedReferenceNumber')
    expect(po).toMatchObject({ status: 'mandatory' })
    expect(po.applyTo).toBeUndefined()
  })
})

describe('coverage — every gated obligation carries (or derives) dependsOn', () => {
  it('every obligation with an applyTo resolves to a dependsOn array', () => {
    const missing = obligations
      .filter((o) => typeof o.applyTo === 'function')
      .filter((o) => {
        const meta = obligationMetadata(o)
        return !Array.isArray(meta.dependsOn)
      })
      .map((o) => o.name)
    expect(missing).toEqual([])
  })
})

describe('coverage — every obligation is on exactly one of the two copy lists', () => {
  it('appears on keptOnCopy or clearedOnCopy, and never both', () => {
    const names = obligations.map((obligation) => obligation.name)
    const onNeither = names.filter(
      (name) => !keptOnCopy.includes(name) && !clearedOnCopy.includes(name)
    )
    const onBoth = names.filter(
      (name) => keptOnCopy.includes(name) && clearedOnCopy.includes(name)
    )

    expect(onNeither).toEqual([])
    expect(onBoth).toEqual([])
  })

  it('names only obligations that exist on the manifest', () => {
    const names = new Set(obligations.map((obligation) => obligation.name))

    expect(keptOnCopy.filter((name) => !names.has(name))).toEqual([])
    expect(clearedOnCopy.filter((name) => !names.has(name))).toEqual([])
  })
})
