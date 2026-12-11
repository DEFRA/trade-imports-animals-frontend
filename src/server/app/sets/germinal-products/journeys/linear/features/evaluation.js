import { evaluationBindings as addresses } from './addresses/evaluation.js'
import { evaluationBindings as commodities } from './commodities/evaluation.js'
import { evaluationBindings as documents } from './documents/evaluation.js'
import { evaluationBindings as importReason } from './import-reason/evaluation.js'
import { evaluationBindings as origin } from './origin/evaluation.js'
import { evaluationBindings as start } from './start/evaluation.js'
import { evaluationBindings as system } from './system/evaluation.js'
import { evaluationBindings as transport } from './transport/evaluation.js'

export const featureEvaluationBindings = Object.freeze([
  system,
  start,
  origin,
  commodities,
  importReason,
  transport,
  documents,
  addresses
])
