import inert from '@hapi/inert'

import { health } from './health/index.js'
import { callCountsRoutes } from './common/helpers/call-counts/call-counts-routes.js'
import { germinalProducts, liveAnimals } from './app/routes.js'
import { serveStaticFiles } from './common/helpers/serve-static-files.js'
import { config } from '../config/config.js'
import { SET_BASE as GERMINAL_PRODUCTS_BASE } from './app/sets/germinal-products/set.js'
import { SET_BASE as LIVE_ANIMALS_BASE } from './app/sets/live-animals/set.js'

export const DEFAULT_SET_BASE = LIVE_ANIMALS_BASE

export const router = {
  plugin: {
    name: 'router',
    async register(server) {
      await server.register([inert])

      await server.register([health])

      if (config.get('callCounts.endpoint.enabled')) {
        await server.register([callCountsRoutes])
      }

      if (config.get('auth.enabled')) {
        await server.register(liveAnimals, {
          routes: { prefix: LIVE_ANIMALS_BASE }
        })
        await server.register(germinalProducts, {
          routes: { prefix: GERMINAL_PRODUCTS_BASE }
        })

        server.route({
          method: 'GET',
          path: '/',
          handler: (_request, h) => h.redirect(DEFAULT_SET_BASE)
        })
      }

      await server.register([serveStaticFiles])
    }
  }
}
