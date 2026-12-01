import { evaluationBindings as addresses } from './addresses/evaluation.js'
import { evaluationBindings as commodities } from './commodities/evaluation.js'
import { evaluationBindings as importReason } from './import-reason/evaluation.js'
import { evaluationBindings as origin } from './origin/evaluation.js'
import { evaluationBindings as system } from './system/evaluation.js'

export const featureEvaluationBindings = Object.freeze([
  system,
  origin,
  commodities,
  importReason,
  addresses
])
