import hapiPino from 'hapi-pino'

import { createLogger } from './logger.js'

const pathToIgnore = (_, request) =>
  request.path === '/public' ||
  request.path.startsWith('/public/') ||
  request.path === '/health' ||
  request.path === '/favicon.ico'

// Flat keys, because the completed request's own `http.response` would
// otherwise replace a nested `http` bound here.
const requestBindings = (request) => ({
  url: { path: request.path },
  'http.request.method': request.method.toUpperCase(),
  'http.request.id': request.info.id
})

const requestLogger = {
  plugin: hapiPino,
  options: {
    instance: createLogger(),
    ignoreFunc: pathToIgnore,
    logEvents: ['response', 'request-error'],
    getChildBindings: requestBindings
  }
}

export { requestLogger }
