import { Agent as HttpAgent } from 'node:http'
import { Agent as HttpsAgent } from 'node:https'
import Wreck from '@hapi/wreck'
import { Agent, Pool, ProxyAgent, errors, setGlobalDispatcher } from 'undici'

import { createLogger } from '../logging/logger.js'
import { config } from '../../../../config/config.js'

class ProxyTunnelPool extends Pool {
  async connect(options) {
    try {
      return await super.connect(options)
    } catch (error) {
      if (error.code !== 'UND_ERR_HEADERS_TIMEOUT') {
        throw error
      }
      throw new errors.ConnectTimeoutError(
        'Proxy did not answer the CONNECT in time'
      )
    }
  }
}

const proxyClientAnsweringWithin =
  (connectTimeout) => (origin, clientOptions) =>
    new ProxyTunnelPool(origin, {
      ...clientOptions,
      headersTimeout: connectTimeout
    })

/**
 * A fetch dispatcher that sends every call through the proxy when one is
 * given, and straight to the target when none is, with the same options on
 * both routes. The environment's proxy variables change neither route. With
 * a `connectTimeout`, a proxy that has not answered the CONNECT for an HTTPS
 * target within it fails the call too.
 *
 * @param {string | null} proxyUrl - the outbound proxy, or null for none
 * @param {import('undici').Agent.Options} [options] - options for every connection, such as `connectTimeout`
 * @returns {import('undici').Dispatcher} the dispatcher
 */
export const createProxyDispatcher = (proxyUrl, options = {}) => {
  if (!proxyUrl) {
    return new Agent(options)
  }
  const { connectTimeout } = options
  return new ProxyAgent({
    ...options,
    uri: proxyUrl,
    ...(connectTimeout === undefined
      ? {}
      : { clientFactory: proxyClientAnsweringWithin(connectTimeout) })
  })
}

const proxyWreckCallsTo = (proxyUrl) => {
  const proxyEnv = { HTTP_PROXY: proxyUrl, HTTPS_PROXY: proxyUrl }
  Wreck.agents.http = new HttpAgent({ proxyEnv })
  Wreck.agents.https = new HttpsAgent({ proxyEnv })
}

/**
 * When HTTP_PROXY is set, sends every fetch and every Wreck call in the
 * process, Bell's included, through that proxy.
 */
export function setupProxy() {
  const proxyUrl = config.get('httpProxy')

  if (proxyUrl) {
    createLogger().info('Outbound fetch and Wreck calls use the HTTP proxy')
    setGlobalDispatcher(createProxyDispatcher(proxyUrl))
    proxyWreckCallsTo(proxyUrl)
  }
}
