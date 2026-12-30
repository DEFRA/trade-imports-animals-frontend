import { buildSetPlugin } from './set-plugin.js'
import {
  allRoutes,
  dispatchPages
} from './sets/live-animals/journeys/linear/features/index.js'
import { liveAnimalsBindings } from './sets/live-animals/set-bindings.js'

export const liveAnimals = buildSetPlugin({
  ...liveAnimalsBindings,
  dispatchPages,
  allRoutes
})
