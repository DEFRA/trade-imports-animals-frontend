import { getOidcConfig } from './get-oidc-config.js'
import { markErrorLogged } from '../server/common/helpers/logging/logged-error.js'
import { tenantFields } from '../server/common/helpers/logging/log-fields.js'
import { config } from '../config/config.js'

const SECOND_MS = 1000
const RETRY_DELAYS_MS = [SECOND_MS, 2 * SECOND_MS, 4 * SECOND_MS]

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function getOidcConfigWithRetry(logger) {
  const discoveryUrl = config.get('defraId.oidcDiscoveryUrl')

  for (let attempt = 1; ; attempt++) {
    try {
      return await getOidcConfig()
    } catch (err) {
      const delayMs = RETRY_DELAYS_MS[attempt - 1]
      const logFields = {
        err,
        url: { full: discoveryUrl },
        ...tenantFields({ attempt })
      }
      if (delayMs === undefined) {
        logger.error(logFields, 'OIDC discovery failed')
        throw markErrorLogged(
          new Error('OIDC discovery failed', { cause: err })
        )
      }
      logger.warn(logFields, 'OIDC discovery failed, retrying')
      await wait(delayMs)
    }
  }
}

export { getOidcConfigWithRetry }
