import hapiPino from 'hapi-pino'

import { createLogger } from './logger.js'

const pathToIgnore = (_, request) =>
  request.path === '/public' ||
  request.path.startsWith('/public/') ||
  request.path === '/health' ||
  request.path === '/favicon.ico'

const requestLogger = {
  plugin: hapiPino,
  options: {
    instance: createLogger(),
    ignoreFunc: pathToIgnore,
    logEvents: ['response', 'request-error'],
    getChildBindings: (request) => ({ url: { path: request.path } })
  }
}

export { requestLogger }
