import { buildDispatch } from './flow/dispatch.js'
import { journeyEntryGuardTarget } from './flow/journey-flow.js'
import { configureSetBindings } from './configure-set-bindings.js'
import { assertObligationPurity } from './obligation-purity.js'
import { assertSetConfigured } from './set-completeness.js'
import { assertFulfilmentBindingCoverage } from './bridge/fulfilment-registry.js'
import { configureRecords } from './engine/persistence/records.js'
import { records } from './services/persistence/records/index.js'
import { configureSession } from './engine/persistence/session.js'
import { session } from './services/persistence/session/index.js'
import { registerJourneyCookie } from './engine/journey.js'
import {
  enterSetContext,
  registerSetMount,
  routeWithSetContext,
  runInRequestContext,
  withSetContext
} from './shared/set-context.js'

export const buildSetPlugin = (bindings) => {
  const { setId, setBase, dispatchPages, allRoutes, sessionCookieNames } =
    bindings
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
          configureSetBindings(setId, bindings)
          assertObligationPurity()
          assertFulfilmentBindingCoverage()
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
