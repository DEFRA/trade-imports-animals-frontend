import { configureFulfilmentRegistry } from './bridge/fulfilment-registry.js'
import { configureReadyForCheckYourAnswers } from './bridge/readiness-config.js'
import { entryGuardTarget, insTypeQuestionUrl } from './flow/entry-guard.js'
import { configureJourneyFlow } from './flow/journey-flow.js'
import { readyForCheckYourAnswers, rowStatus } from './flow/section-status.js'
import { configureObligationSet } from './model/obligations/manifest.js'

/**
 * Configures a set's obligation set, fulfilment registry, readiness rule, journey
 * flow and own seams.
 *
 * @param {string} setId - the set being configured.
 * @param {object} bindings - the set's obligation set, fulfilment bindings,
 * flow config, strip label and `configureSet` hook.
 */
export const configureSetBindings = (
  setId,
  {
    obligationSet,
    featureEvaluationBindings,
    flowConfig,
    stripLabel,
    configureSet = () => {}
  }
) => {
  configureObligationSet(setId, obligationSet)
  configureFulfilmentRegistry(setId, featureEvaluationBindings)
  configureReadyForCheckYourAnswers(setId, readyForCheckYourAnswers)
  configureJourneyFlow(setId, {
    ...flowConfig,
    rowStatus,
    insTypeQuestionUrl,
    entryGuardTarget,
    stripLabel
  })
  configureSet(setId)
}
