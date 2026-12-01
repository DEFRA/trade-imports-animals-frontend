import { evaluationBindings as addresses } from './addresses/evaluation.js'
import { evaluationBindings as origin } from './origin/evaluation.js'
import { evaluationBindings as system } from './system/evaluation.js'

export const featureEvaluationBindings = Object.freeze([
  system,
  origin,
  addresses
])
