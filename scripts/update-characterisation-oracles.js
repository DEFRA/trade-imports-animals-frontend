/**
 * Rewrite the characterisation oracles from the current code.
 *
 * The oracles are a byte-for-byte golden of what the fulfilment assembly, the
 * obligation evaluation and the notification mapper produce for each answer set
 * in the corpus. Run this when a deliberate change moves one of those outputs,
 * then read the diff: every line of it is a behaviour change to account for.
 */
import { writeFileSync } from 'node:fs'

import '../test/setup-obligation-set.js'
import { assembleFulfilments } from '../src/server/app/bridge/assemble-fulfilments.js'
import { projectAnswers } from '../src/server/app/bridge/fulfilments/index.js'
import { characterisationCorpus } from '../src/server/app/sets/live-animals/journeys/linear/fixtures/characterisation-corpus.js'
import { createObligationEvaluator } from '../src/server/app/model/obligations/evaluator.js'
import { obligationSet } from '../src/server/app/model/obligations/manifest.js'
import { fulfilmentToNotification } from '../src/server/app/services/persistence/records/notification-mapper/index.js'

const ORACLES = new URL(
  '../src/server/app/sets/live-animals/journeys/linear/fixtures/characterisation-oracles.json',
  import.meta.url
)

const { obligations } = obligationSet()
const evaluator = createObligationEvaluator({ obligations })

const oracleFor = ({ answers }) => {
  const fulfilments = assembleFulfilments(answers)
  return {
    fulfilments,
    evaluation: evaluator.evaluate(fulfilments),
    answersFromFulfilments: projectAnswers(fulfilments),
    mapperA: fulfilmentToNotification(fulfilments, answers.referenceNumber)
  }
}

const oracles = Object.fromEntries(
  characterisationCorpus.map((entry) => [entry.name, oracleFor(entry)])
)

writeFileSync(ORACLES, `${JSON.stringify(oracles, null, 2)}\n`)
console.log(
  `Wrote ${Object.keys(oracles).length} oracles to ${ORACLES.pathname}`
)
