import { buildSetPlugin } from './set-plugin.js'
import {
  allRoutes,
  dispatchPages
} from './sets/germinal-products/journeys/linear/features/index.js'
import { germinalProductsBindings } from './sets/germinal-products/set-bindings.js'

export const germinalProducts = buildSetPlugin({
  ...germinalProductsBindings,
  dispatchPages,
  allRoutes
})
