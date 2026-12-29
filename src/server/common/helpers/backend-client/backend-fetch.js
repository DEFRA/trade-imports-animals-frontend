import { Dispatcher1Wrapper } from 'undici'

import { config } from '../../../../config/config.js'
import { createLogger } from '../logging/logger.js'
import {
  externalCallAction,
  measureExternalResponse
} from '../metrics/external-call-metrics.js'
import { createProxyDispatcher } from '../proxy/setup-proxy.js'
import { BACKEND_DEPENDENCY } from './backend-dependency.js'

const dispatcher = new Dispatcher1Wrapper(
  createProxyDispatcher(config.get('httpProxy'), { connectTimeout: 2000 })
)

const logger = createLogger()

const isConnectError = (error) =>
  ['UND_ERR_CONNECT_TIMEOUT', 'ECONNREFUSED'].includes(error?.cause?.code)

const fetchOnce = (url, init) => fetch(url, { ...init, dispatcher })

const fetchRetryingConnection = async (operation, url, init) => {
  try {
    return await fetchOnce(url, init)
  } catch (error) {
    if (!isConnectError(error)) {
      throw error
    }
    logger.warn(
      {
        err: error,
        event: {
          action: externalCallAction({
            dependency: BACKEND_DEPENDENCY,
            operation
          })
        }
      },
      'Backend connection did not open, retrying once'
    )
    return fetchOnce(url, init)
  }
}

/**
 * Makes one call to the journey backend, recorded as one external call under
 * the operation it names, timed from the first attempt. A connection that is
 * refused, or has not opened after two seconds (when a proxy is set: the
 * connection to the proxy, and the proxy's answer to the CONNECT for an
 * HTTPS backend), is logged at warn on the service logger and tried once more.
 *
 * @param {string} operation - the backend operation, a fixed name such as `get-fulfilment`
 * @param {string | URL} url - the backend URL
 * @param {RequestInit} [init] - the fetch options, passed through unchanged
 * @returns {Promise<Response>} the backend's response
 */
export const backendFetch = (operation, url, init) =>
  measureExternalResponse({ dependency: BACKEND_DEPENDENCY, operation }, () =>
    fetchRetryingConnection(operation, url, init)
  )
