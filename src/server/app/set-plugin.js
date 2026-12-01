import { buildDispatch } from './flow/dispatch.js'
import {
  configureJourneyFlow,
  journeyEntryGuardTarget
} from './flow/journey-flow.js'
import { entryGuardTarget, insTypeQuestionUrl } from './flow/entry-guard.js'
import { assertObligationPurity } from './obligation-purity.js'
import { assertSetConfigured } from './set-completeness.js'
import {
  assertFulfilmentBindingCoverage,
  configureFulfilmentRegistry
} from './bridge/fulfilment-registry.js'
import { configureObligationSet } from './model/obligations/manifest.js'
import { configureRecords } from './engine/persistence/records.js'
import { records } from './services/persistence/records/index.js'
import { configureSession } from './engine/persistence/session.js'
import { session } from './services/persistence/session/index.js'
import { registerJourneyCookie } from './engine/journey.js'
import { configureReadyForCheckYourAnswers } from './bridge/readiness-config.js'
import { readyForCheckYourAnswers, rowStatus } from './flow/section-status.js'
import {
  enterSetContext,
  registerSetMount,
  routeWithSetContext,
  runInRequestContext,
  withSetContext
} from './shared/set-context.js'

export function buildSetPlugin({
  setId,
  setBase,
  obligationSet,
  featureEvaluationBindings,
  dispatchPages,
  allRoutes,
  flowConfig,
  sessionCookieNames,
  stripLabel,
  configureSet = () => {}
}) {
  return {
    plugin: {
      name: setId,
      register: async (server) => {
        registerSetMount(setId, setBase)
        await withSetContext(setId, async () => {
          server.ext(
            'onPreAuth',
            (_request, h) => {
              enterSetContext(setId)
              return h.continue
            },
            { sandbox: 'plugin' }
          )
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
          assertObligationPurity()
          assertFulfilmentBindingCoverage()
          configureSet(setId)
          buildDispatch(setId, dispatchPages)
          configureRecords(setId, records)
          configureSession(setId, session, sessionCookieNames)
          registerJourneyCookie(server)
          server.ext(
            'onPreHandler',
            async (request, h) => {
              const target = await runInRequestContext(request, setId, () =>
                journeyEntryGuardTarget(request, h)
              )
              return target ? h.redirect(target).takeover() : h.continue
            },
            { sandbox: 'plugin' }
          )
          server.route(
            allRoutes.map((route) => routeWithSetContext(setId, route))
          )
          assertSetConfigured(server, setId)
        })
      }
    }
  }
}
