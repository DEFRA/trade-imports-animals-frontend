import { config } from '../../../config/config.js'

/** Whether the service runs against stubs rather than the real services.
 * Never true in production. */
export const isStubMode = () =>
  config.get('stubMode') && !config.get('isProduction')
